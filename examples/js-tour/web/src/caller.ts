import { area, type Shape } from "../target/js/tour/language/enums.js";
import { addUp } from "../target/js/tour/language/failures.js";
import { BloodError } from "../target/js/blood-runtime.js";

const plot: Shape = { $: "Box", width: 3, height: 2 };
console.log(area(plot)); // 6

try {
  addUp("12\nx");
} catch (error) {
  if (error instanceof BloodError) console.log(error.type, error.value);
  // tour.language.failures.BadLine { line: 2, text: "x" }
}
