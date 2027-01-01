import type { EditableBusinessConfiguration, OpeningHoursRule } from "../../../src/modules/business/index.js";
import { copyCatalogValue, parsePrice, priceText } from "./catalog-editor.js";

type Config = EditableBusinessConfiguration;
export function starterForm(config: Config) {
  const [location] = config.locations;
  const [service] = config.services;
  const offering = location?.services[0];
  if (!config.active || config.locations.length !== 1 || !location?.active || location.openingHours.length ||
      location.professionals.length || config.professionals.length || config.services.length !== 1 ||
      !service?.active || location.services.length !== 1 || !offering?.active || offering.serviceId !== service.id) return;
  const clean = (value: string) => value === "Pending configuration" ? "" : value;
  return {
    name: config.name === "New business" ? "" : config.name, street: clean(location.address.line1),
    city: clean(location.address.city), timezone: location.timezone, days: [1,2,3,4,5] as OpeningHoursRule["dayOfWeek"][],
    start: "09:00", end: "17:00", service: service.name, duration: service.durationMinutes,
    price: priceText(offering.price), currency: offering.price.currency, person: "",
  };
}
type Form = NonNullable<ReturnType<typeof starterForm>>;

export function completeStarter(config: Config, form: Form, personId: string): Config {
  if (!starterForm(config)) throw Error("Setup has changed. Reload your settings before continuing.");
  if (![form.name,form.street,form.city,form.service,form.person].every(value => value.trim()))
    throw Error("Enter your business name, address, service and team member.");
  if (!form.days.length) throw Error("Select at least one working day.");
  const minutes = (value: string) => Number(value.slice(0,2))*60 + Number(value.slice(3));
  const window = minutes(form.end) - minutes(form.start);
  if (!(window > 0)) throw Error("Closing time must be after opening time.");
  if (!Number.isInteger(form.duration) || form.duration < 1 || form.duration > window)
    throw Error("Choose an appointment length that fits within your opening hours.");

  const next = copyCatalogValue(config);
  const location = next.locations[0]!;
  const service = next.services[0]!;
  next.name = form.name.trim();
  if (location.name === "Main office" || location.name === config.name) location.name = next.name;
  location.address.line1 = form.street.trim();
  location.address.city = form.city.trim();
  location.timezone = form.timezone;
  location.openingHours = form.days.map(dayOfWeek => ({ dayOfWeek, startTime: form.start, endTime: form.end }));
  service.name = form.service.trim();
  service.durationMinutes = form.duration;
  const offer = location.services[0]!;
  offer.price = parsePrice(form.price, offer.price.currency);
  next.professionals.push({ id: personId, displayName: form.person.trim(), active: true });
  location.professionals.push({ professionalId: personId, active: true, serviceIds: [service.id], openingHours: [] });
  return next;
}
