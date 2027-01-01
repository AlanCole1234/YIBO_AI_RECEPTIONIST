import type { FastifyInstance } from "fastify";

export async function registerHealthRoutes(server: FastifyInstance): Promise<void> {
  server.get("/api/health", async () => ({ status: "ok" }));
}

// Registered only on the loopback beta API. No credentials, call details or provider errors.
export function registerPhoneProbe(server: FastifyInstance, connected: () => boolean): void {
  server.get("/internal/phone", async (request, reply) => {
    reply.header("cache-control", "no-store");
    if (request.raw.socket.remoteAddress !== "127.0.0.1") return reply.code(404).send();
    return reply.code(connected() ? 204 : 503).send();
  });
}
