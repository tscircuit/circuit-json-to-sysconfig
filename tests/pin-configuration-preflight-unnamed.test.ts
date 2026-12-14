import { expect, test } from "bun:test"
import { validateCircuitPinConfiguration } from "../lib"

test("generated names in imported MCU records never leak through typed pin findings", () => {
  const findings = validateCircuitPinConfiguration([
    {
      type: "source_component",
      ftype: "simple_chip",
      source_component_id: "source_component_42",
      name: "source_component_42",
      manufacturer_part_number: "CC2340R52E0RGER",
    },
    {
      type: "source_port",
      source_port_id: "source_port_3",
      source_component_id: "source_component_42",
      name: "source_port_3",
      pin_number: 3,
      is_gpio: true,
    },
    {
      type: "source_trace",
      source_trace_id: "source_trace_0",
      connected_source_port_ids: ["source_port_3"],
      connected_source_net_ids: [],
    },
  ])
  expect(findings).toHaveLength(1)
  expect(findings[0]?.message).toContain("unnamed MCU pin 3")
  expect(findings[0]?.message).toContain("GPIO direction is missing")
  expect(findings[0]?.message).not.toContain("source_component_42")
  expect(findings[0]?.message).not.toContain("source_port_3")
})
