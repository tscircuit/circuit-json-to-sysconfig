import type { CircuitJson, SourceSimpleChip } from "circuit-json"
import { CircuitJsonToSysConfigConverter } from "./CircuitJsonToSysConfigConverter"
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
  return circuitJson.filter(
    (component): component is SourceSimpleChip =>
      component.type === "source_component" &&
      component.ftype === "simple_chip" &&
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
  for (const mcu of getPinConfigurationTargets(circuitJson)) {
    if (mcu.do_not_place) continue
    try {
      const converter = new CircuitJsonToSysConfigConverter(
        circuitJson.map((component) =>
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
            : `${mcu.name || "Unnamed MCU"}: pin configuration could not be validated. Rebuild with complete physical pins and valid pinAttributes.`,
      })
    }
  }
  return diagnostics
}
