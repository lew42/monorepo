// Lanes: the arithmetic Masonry runs. node public/framework/ux/Masonry/Lanes.test.mjs
import Test from "../../core/Test/Test.js";
import Lanes from "./Lanes.js";

const t = new Test("Lanes: columns near 500px within 300-750, shortest column first, leftmost on a tie");

const range = { min: 300, target: 500, max: 750 };
t.eq(Lanes.count(368, range, 16), 1, "a phone is one column");
t.eq(Lanes.count(1000, range, 24), 2, "1000px is two columns of about 488px");
t.eq(Lanes.count(1600, range, 24), 3, "1600px is three columns of about 517px");
t.eq(Lanes.count(2668, range, 40), 5, "2668px is five columns of about 502px");
t.eq(Lanes.count(700, range, 0), 1, "700px stays one column: two would be 350 each, but one is under the 750 max and nearer 500");
t.eq(Lanes.count(800, range, 0), 2, "800px is two: one column would be 800, over the 750 max");
t.eq(Lanes.count(200, range, 0), 1, "never fewer than one column, however narrow");

const lanes = new Lanes({ count: 3, gap: 20 });
t.eq([lanes.place(100), lanes.place(30), lanes.place(50)], [0, 1, 2], "the first row fills left to right");
t.eq(lanes.place(10), 1, "the next item joins the shortest column (1, bottom 50)");
t.eq(lanes.heights, [120, 80, 70], "each column's bottom carries its items and their gaps");
t.eq(lanes.place(40), 2, "then column 2 (bottom 70) is the shortest");

const tied = new Lanes({ count: 3, tolerance: 4 });
tied.place(50); tied.place(45); tied.place(48);
t.eq(tied.place(20), 1, "within the tolerance the leftmost near-shortest wins (45 is shortest, 48 is 3 over and to its right, 50 is 5 over)");

const again = new Lanes({ count: 3, gap: 20, heights: [120, 80, 70] });
t.eq(again.place(10), 2, "starting from measured bottoms (streaming) places like a running wall");

t.eq(lanes.height, Math.max(...lanes.heights) - 20, "height is the tallest bottom without its trailing gap");
t.eq(new Lanes({ count: 3 }).height, 0, "an empty wall is 0 tall");

t.done();
