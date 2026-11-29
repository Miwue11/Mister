// Etiqueta con el nombre del dueño en su color.
import { displayName } from "../lib/format.js";
import { memberStyle } from "../lib/members.js";

export const OwnerTag = ({ member }) => (member ? <span className="tag own" style={memberStyle(member)}>{displayName(member)}</span> : null);
