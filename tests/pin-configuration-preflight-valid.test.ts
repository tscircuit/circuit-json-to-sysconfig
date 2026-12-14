import { expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import type { CircuitJson } from "circuit-json"
import { validateCircuitPinConfiguration } from "../lib"

test("existing pin selections validate without another firmware request", () => {
  const circuit: CircuitJson = JSON.parse(
    readFileSync(
      new URL("./fixtures/derived-cc2340/circuit.json", import.meta.url),
      "utf8",
    ),
  )
  expect(validateCircuitPinConfiguration(circuit)).toEqual([])
})
