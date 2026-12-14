import { getUnpopulatedSourceComponentIds } from "@tscircuit/circuit-json-util"
import type { CircuitJson, SourceSimpleChip } from "circuit-json"
import { CircuitJsonToSysConfigConverter } from "./CircuitJsonToSysConfigConverter"
import { formatCc2340Component } from "./cc2340/format-pin-label"
import { PinConfigurationError } from "./cc2340/pin-configuration-error"
import { cc2340r5rge } from "./targets/cc2340r5rge"

export interface PinConfigurationDiagnostic {
  sourceComponentId: SourceSimpleChip["source_component_id"]
  message: string
}

/** Only targets with request-free validation are checked. Legacy AM2434 needs an explicit request. */
export function getPinConfigurationTargets(
  circuitJson: CircuitJson,
): SourceSimpleChip[] {
  const unpopulatedSourceComponentIds =
    getUnpopulatedSourceComponentIds(circuitJson)
  return circuitJson.filter(
    (component): component is SourceSimpleChip =>
      component.type === "source_component" &&
      component.ftype === "simple_chip" &&
      !unpopulatedSourceComponentIds.has(component.source_component_id) &&
      component.manufacturer_part_number?.trim().toUpperCase() ===
        cc2340r5rge.manufacturer_part_number,
  )
}

/** Reuse the same target, pinmux, direction, pull, drive and clock validation as SysConfig generation.
 * Does not execute TI's native tool or promise complete firmware/hardware operation.
 */
export function validateCircuitPinConfiguration(
  circuitJson: CircuitJson,
): PinConfigurationDiagnostic[] {
  const diagnostics: PinConfigurationDiagnostic[] = []
  const unpopulatedSourceComponentIds =
    getUnpopulatedSourceComponentIds(circuitJson)
  const populatedConnections = circuitJson.filter(
    (element) =>
      (element.type !== "source_component" &&
        element.type !== "source_component_internal_connection") ||
      !unpopulatedSourceComponentIds.has(element.source_component_id),
  )
  for (const mcu of getPinConfigurationTargets(circuitJson)) {
    try {
      const converter = new CircuitJsonToSysConfigConverter(
        populatedConnections.map((component) =>
          component === mcu
            ? {
                ...component,
                manufacturer_part_number: cc2340r5rge.manufacturer_part_number,
              }
            : component,
        ),
        { source_component_id: mcu.source_component_id },
      )
      converter.runUntilFinished()
    } catch (error) {
      diagnostics.push({
        sourceComponentId: mcu.source_component_id,
        message:
          error instanceof PinConfigurationError
            ? error.message
            : `${formatCc2340Component(mcu)}: pin configuration could not be validated. Rebuild with complete physical pins and valid pinAttributes.`,
      })
    }
  }
  return diagnostics
}
