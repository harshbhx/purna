// The headsets and glasses Purna is coming to, each with where it stands today in plain words.
import { DEVICE_IDS } from "@/lib/site-text";
import { useSite } from "./site";

export function DeviceList({ full = false }: { full?: boolean }) {
  const { t } = useSite();
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {DEVICE_IDS.map((id) => {
        const d = t.devices.list[id];
        return (
          <li key={id} id={`device-${id}`} className={`grid gap-x-12 gap-y-1.5 border-t-2 border-border py-6 last:border-b-2 ${full ? "md:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] md:py-8" : ""}`}>
            <h3 className="display m-0 text-[26px]">{d.name}</h3>
            <div>
              <p className="m-0 max-w-[58ch] text-[18px]">{full ? d.body : d.line}</p>
              <p className="m-0 mt-1.5 text-[17px] text-muted-foreground">{d.state}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
