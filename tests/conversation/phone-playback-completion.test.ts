import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DEFAULT_AGENT_BEHAVIOR, type AgentDefinition, type ToolExecutor } from "../../src/modules/agents/index.js";
import { resetCallLiveness } from "../../src/modules/calls/index.js";
import { ConversationService, OpenAIRealtimeAdapter, type AudioFrame, type ConversationTransport,
  type RealtimeConnection } from "../../src/modules/conversation/index.js";
import { PcmuRtpPacer } from "../../src/modules/telephony/infrastructure/asterisk/asterisk-rtp-voice-media-gateway.js";
import { RealtimeToUlawStream } from "../../src/modules/voice/index.js";

const cleanup: Array<() => Promise<void>> = [];
beforeEach(() => { vi.useFakeTimers(); });
afterEach(async () => {
  for (const close of cleanup.splice(0)) await close();
  resetCallLiveness(); vi.useRealTimers();
});

async function fixture() {
  let receive!: (event: unknown) => void;
  const sent: unknown[] = [];
  const close = vi.fn();
  const connection: RealtimeConnection = {
    send: event => { sent.push(event); }, close,
    onEvent: handler => { receive = handler; }, onError: () => {}, onClose: () => {},
  };
  const adapter = new OpenAIRealtimeAdapter({ apiKey: "synthetic-only", mode: "audio",
    connectionFactory: { connect: async () => connection }, logger: { error: () => {} } });
  const packets: Array<{ payload: Uint8Array; turn: string }> = [];
  const idle = vi.fn();
  let onIdle: (() => void) | undefined;
  let turn: string | undefined;
  let converter = new RealtimeToUlawStream();
  const pacer = new PcmuRtpPacer({ callId: "synthetic-playback", monotonicNow: () => Date.now(), log: () => {},
    send: async (payload, id, _depth, timing) => {
      packets.push({ payload: payload.slice(), turn: id });
      if (timing.queueBecameEmpty) { idle(); onIdle?.(); }
    } });
  const finishAudio = vi.fn((id: string) => pacer.finishTurn(id));
  const transport: ConversationTransport = {
    inboundAudio: (async function* () {})(),
    outboundAudio: {
      write: async (frame, id) => {
        if (turn !== id) { turn = id; converter = new RealtimeToUlawStream(); }
        pacer.enqueue(converter.convert(frame), id);
      },
      finishAudio,
      onPlaybackIdle: listener => { onIdle = listener; return () => { onIdle = undefined; }; },
      getBargeInDiagnostics: () => ({ outboundRtpPlaying: pacer.isPlaying(), outboundQueueDepth: pacer.queueDepth() }),
      interrupt: async () => {
        if (!pacer.queueDepth() || !turn) return undefined;
        const position = { assistantTurnId: turn, audioEndMs: packets.length * 20 };
        pacer.clear("barge_in"); onIdle?.(); return position;
      },
    }, close: async () => pacer.stop("call_closed"),
  };
  const execute = vi.fn<ToolExecutor["execute"]>(async (_context, call) => ({
    toolCallId: call.toolCallId, ok: true, data: { slots: [] },
  }));
  const agent: AgentDefinition = {
    instructions: "Synthetic scheduling test", locale: "en-US",
    conversation: { model: "gpt-realtime-2.1", maxOutputTokens: 512, reasoningEffort: "minimal", tracing: "disabled", truncation: { mode: "auto" } },
    audio: { voice: "marin", noiseReduction: "near_field", turnDetection: { type: "server_vad", createResponse: true, interruptResponse: true } },
    behavior: structuredClone(DEFAULT_AGENT_BEHAVIOR), toolChoice: "auto", parallelToolCalls: false, channel: "phone",
    trustedContext: { tenantId: "synthetic", locationId: "default", callId: "synthetic-playback", customerId: "synthetic" },
    tools: [{ name: "check_availability", description: "Synthetic availability", inputSchema: { type: "object" } }],
    toolExecutor: { execute },
  };
  const session = await new ConversationService({ runtime: adapter }).start({ conversationId: "synthetic-playback", agent, transport });
  cleanup.push(() => session.close());
  const response = (id: string, samples = 2640) => {
    receive({ type: "response.created", response: { id } });
    const frame: AudioFrame = { data: new Uint8Array(samples * 2), codec: "pcm_s16le", sampleRate: 24000, channels: 1 };
    receive({ type: "response.output_audio.delta", item_id: id, content_index: 0, delta: Buffer.from(frame.data).toString("base64") });
  };
  const audioDone = (id?: string) => receive({ type: "response.output_audio.done", item_id: id });
  const responseDone = (id: string) => receive({ type: "response.done", response: { id, status: "completed" } });
  return { receive, response, audioDone, responseDone, packets, pacer, idle, close, finishAudio, execute, sent };
}

it.each([240, 2640, 2880])("drains ordinary %i-sample prompts and continues to availability without hanging up", async samples => {
  const f = await fixture();
  f.response("question", samples); f.audioDone("question"); f.responseDone("question");
  await vi.advanceTimersByTimeAsync(400);
  expect(f.pacer.queueDepth()).toBe(0);
  expect(f.packets).toHaveLength(Math.ceil(samples / 480));
  if (samples % 480) expect([...f.packets.at(-1)!.payload.slice((samples / 3) % 160)]).toEqual(Array(80).fill(255));
  expect(f.idle).toHaveBeenCalledTimes(1);
  f.receive({ type: "input_audio_buffer.speech_started", item_id: "friday" });
  f.receive({ type: "input_audio_buffer.speech_stopped", item_id: "friday" });
  f.receive({ type: "response.created", response: { id: "availability" } });
  f.receive({ type: "response.function_call_arguments.done", call_id: "check", name: "check_availability", arguments: "{}" });
  f.responseDone("availability");
  await vi.advanceTimersByTimeAsync(1);
  expect(f.execute).toHaveBeenCalledTimes(1);
  f.response("options"); f.audioDone("options"); f.responseDone("options");
  await vi.advanceTimersByTimeAsync(16000);
  expect(f.pacer.queueDepth()).toBe(0); expect(f.close).not.toHaveBeenCalled();
});

it("does not pad on response.done, missing/stale completion, or an interrupted turn", async () => {
  const f = await fixture();
  f.response("old"); f.responseDone("old");
  await vi.advanceTimersByTimeAsync(300);
  expect(f.pacer.queueDepth()).toBe(80);
  f.audioDone(); f.audioDone("unknown");
  await vi.advanceTimersByTimeAsync(0);
  expect(f.finishAudio).not.toHaveBeenCalled();
  f.receive({ type: "input_audio_buffer.speech_started", item_id: "interrupt" });
  await vi.advanceTimersByTimeAsync(0);
  f.response("new", 240);
  f.audioDone("old");
  await vi.advanceTimersByTimeAsync(300);
  expect(f.pacer.queueDepth()).toBe(80);
  expect(f.finishAudio).not.toHaveBeenCalled();
  f.audioDone("new"); f.audioDone("new");
  await vi.advanceTimersByTimeAsync(300);
  expect(f.finishAudio).toHaveBeenCalledTimes(1);
  expect(f.pacer.queueDepth()).toBe(0); expect(f.close).not.toHaveBeenCalled();
});
