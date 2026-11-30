import { SAFETY_LABEL, type Safety } from "../lib/api";

export default function StatusDot({ safety }: { safety: Safety }) {
  return <span className={`sticker ${safety}`} role="img" aria-label={SAFETY_LABEL[safety]} />;
}
export function StatusBadge({ safety }: { safety: Safety }) {
  return <span className={`badge ${safety}`}><i />{SAFETY_LABEL[safety]}</span>;
}
