// The headsets and glasses Purna is coming to, each with where it stands today in plain words.
import { DEVICE_IDS } from "@/lib/site-text";
import { useSite } from "./site";

export function DeviceList({ full = false }: { full?: boolean }) {
  const { t } = useSite();
  return (
    <ul className="m-0 list-none border-t border-border p-0">
      {DEVICE_IDS.map((id) => {
        const d = t.devices.list[id];
        return (
          <li key={id} id={`device-${id}`} className="grid gap-x-10 gap-y-2 border-b border-border py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] md:py-7">
            <h3 className="m-0 text-[22px] leading-tight font-semibold md:text-[25px]">{d.name}</h3>
            <div>
              <p className="m-0 max-w-[58ch] text-[17px] md:text-[18px]">{full ? d.body : d.line}</p>
              <p className="m-0 mt-2 text-[16px] text-muted-foreground">{d.state}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
