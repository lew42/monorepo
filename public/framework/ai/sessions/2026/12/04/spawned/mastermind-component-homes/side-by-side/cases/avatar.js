import { div, span, img } from "/framework/core/View/View.js";
import "/framework/ui/ui.js";
import L42Avatar from "/framework/lew42/L42Avatar.js";

const FACE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3E%3Crect width='8' height='8' fill='%23FF6157'/%3E%3Ccircle cx='4' cy='3' r='1.6' fill='%23fff'/%3E%3C/svg%3E";

export const old = () => div.c("flex v gap", () => {
	div.c("ui-avatars", () => {
		span.c("ui-avatar", "ML");
		span.c("ui-avatar accent", "AK");
		span.c("ui-avatar wash", "+4");
	});
	div.c("flex gap v-center", () => {
		span.c("ui-avatar", () => img().attr("src", FACE).attr("alt", ""));
		span.c("ui-avatar", () => img().attr("src", FACE).attr("alt", "")).style("--avatar", "3.5em");
		span.c("ui-avatar", "A Very Long Name");
		span.c("ui-avatar", "");
	});
});

export const neu = () => div.c("flex v gap", () => {
	div.c("flex gap v-center", () => {
		new L42Avatar({ name: "Mona Lima" });
		new L42Avatar({ initials: "AK" });
		new L42Avatar({ src: FACE, name: "Face" });
		new L42Avatar({ src: FACE, name: "Face", size: 3 });
		new L42Avatar({ name: "A Very Long Name" });
		new L42Avatar({ name: "" });
	});
});
