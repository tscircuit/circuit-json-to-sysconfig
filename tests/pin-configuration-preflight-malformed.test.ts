import { expect, test } from "bun:test"
import { validateCircuitPinConfiguration } from "../lib"

test("missing physical records produce readable diagnostics and unrelated chips are not claimed validated", () => {
  expect(
    validateCircuitPinConfiguration([
      {
        type: "source_component",
        ftype: "simple_chip",
        source_component_id: "opaque-id",
        name: "U1",
        manufacturer_part_number: "CC2340R52E0RGER",
      },
    ]),
  ).toMatchObject([{ message: expect.stringContaining("U1") }])
  expect(validateCircuitPinConfiguration([])).toEqual([])
})
