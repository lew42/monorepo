import L42View from "./L42View.js";
import "./L42Text.js";
import "./L42Scope.js";
import "./L42Stack.js";
import "./L42Cols.js";
import "./L42Section.js";
import "./L42Image.js";
import "./L42Avatar.js";
import "./L42Button.js";
import "./L42Buttons.js";
import "./L42Card.js";
import "./L42Panel.js";
import "./L42PanelSection.js";
import "./L42List.js";
import "./L42Item.js";
import "./L42Toggle.js";
import "./L42Check.js";
import "./L42Field.js";
import "./L42NavBar.js";
import "./L42TabBar.js";
import "./L42Sidebar.js";
import "./L42Shell.js";
import "./L42Stat.js";
import "./L42Screen.js";
import "./L42Pill.js";
import "./L42Tile.js";
import "./L42Table.js";
import "./L42Board.js";

/* Lew42 v3, the whole kit, from one import:
 *   import L42 from "/framework/lew42/L42.js";
 *   L42.card({ title: "Hi" }, () => { L42.button({ label: "Go", role: "primary" }); });
 *   L42.build({ is: "card", title: "Hi", children: [...] });   // the same, from JSON
 * One factory per registered component (L42View.types), named as in JSON: L42.card, L42["panel-section"], … */
export default class L42 {
	static build(node){ return L42View.build(node); }
	static get types(){ return L42View.types; }
}
for (const [name, Class] of Object.entries(L42View.types)) L42[name] = (o, fill) => new Class(o, fill);
