import Item from "../../Item/Item.js";
import View from "../../View/View.js";

/* {"type":"part-view","class":"./MyChart.js","data":{"value":92}} — a module in the page's folder, drawn here.
   One implementation with the page-level `place` line: Jsonl.draw_module (Jsonl.js). */
export default class PageModule extends Item {}
PageModule.View = class PageModuleView extends View {
	render(){
		const page = this.item.parent;   // a part's parent is the page that holds it (root() would walk on to the site root)
		const url = new URL(this.item.get("class"), location.origin + page.log_folder()).href;
		return page.draw_module(url, { item: this.item, ...this.item.get("data") });
	}
};
Item.register(PageModule, "part-view");
