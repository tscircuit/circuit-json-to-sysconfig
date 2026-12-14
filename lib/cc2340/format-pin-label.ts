import { getReadableCircuitName } from "@tscircuit/circuit-json-util"
import type { CircuitJson, SourcePort, SourceSimpleChip } from "circuit-json"

export function formatCc2340Component(component: SourceSimpleChip): string {
  const name = getReadableCircuitName({
    name: component.name,
    id: component.source_component_id,
    fallback: "unnamed MCU",
  })
  return `${name} (${component.manufacturer_part_number})`
}

/** Show circuit names and physical pins, never generated record IDs. */
export function formatCc2340Pin(
  port: SourcePort,
  ctx: { circuitJson: CircuitJson },
): string {
  const component = ctx.circuitJson.find(
    (element) =>
      element.type === "source_component" &&
      element.source_component_id === port.source_component_id,
  )
  const componentName = getReadableCircuitName({
    name: component?.type === "source_component" ? component.name : undefined,
    id: port.source_component_id ?? "",
    fallback: "unnamed MCU",
  })
  const pinName = getReadableCircuitName({
    name: port.name,
    id: port.source_port_id,
    fallback: "unnamed pin",
  })
  return `${componentName} pin ${port.pin_number ?? "unspecified"} (${pinName})`
}
