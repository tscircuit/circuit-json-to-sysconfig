import { expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import type { CircuitJson } from "circuit-json"
import { validateCircuitPinConfiguration } from "../lib"

test("the published pedometer cannot silently pass when connected MCU pin functions are undeclared", () => {
  const circuit: CircuitJson = JSON.parse(
    readFileSync(
      new URL("./fixtures/pedometer/circuit.json.txt", import.meta.url),
      "utf8",
    ),
  )
  const findings = validateCircuitPinConfiguration(circuit)
  expect(findings).toHaveLength(1)
  expect(findings[0]?.message).toContain("GPIO direction is missing")
  expect(findings[0]?.message).not.toContain("source_port_")
  expect(findings[0]?.message).not.toContain("source_component_")
})
