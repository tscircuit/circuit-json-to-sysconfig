import { expect, test } from "bun:test"
import { any_circuit_element, type CircuitJson } from "circuit-json"
import { convertCircuitJsonToSysConfig } from "../lib"
import fixture from "./fixtures/derived-cc2340/lf-crystal.circuit.json"

function createCrystalCircuit(): CircuitJson {
  return any_circuit_element.array().parse(fixture)
}

test("rejects LF crystal nets shorted to power or ground rails while allowing passive load capacitors", () => {
  const shortedToGnd = createCrystalCircuit()
  shortedToGnd.push(
    {
      type: "source_net",
      source_net_id: "gnd_rail",
      name: "GND",
      member_source_group_ids: [],
      is_ground: true,
    },
    {
      type: "source_trace",
      source_trace_id: "short_gnd",
      connected_source_port_ids: ["lf_p"],
      connected_source_net_ids: ["gnd_rail"],
    },
  )
  expect(() => convertCircuitJsonToSysConfig(shortedToGnd)).toThrow(
    /power or ground rail/,
  )

  const withLoadCaps = createCrystalCircuit()
  withLoadCaps.push(
    {
      type: "source_net",
      source_net_id: "gnd_rail",
      name: "GND",
      member_source_group_ids: [],
      is_ground: true,
    },
    {
      type: "source_component",
      source_component_id: "load_cap_1",
      ftype: "simple_capacitor",
      name: "C1",
      capacitance: 12e-12,
    },
    {
      type: "source_port",
      source_port_id: "c1_p1",
      source_component_id: "load_cap_1",
      name: "pin1",
      pin_number: 1,
    },
    {
      type: "source_port",
      source_port_id: "c1_p2",
      source_component_id: "load_cap_1",
      name: "pin2",
      pin_number: 2,
    },
    {
      type: "source_trace",
      source_trace_id: "c1_to_lf_p",
      connected_source_port_ids: ["c1_p1"],
      connected_source_net_ids: ["net_p"],
    },
    {
      type: "source_trace",
      source_trace_id: "c1_to_gnd",
      connected_source_port_ids: ["c1_p2"],
      connected_source_net_ids: ["gnd_rail"],
    },
  )
  expect(convertCircuitJsonToSysConfig(withLoadCaps).getString()).toContain(
    'CCFG.srcClkLF = "LF XOSC"',
  )
})

test("rejects second crystal or external IC port attached to one LF crystal net", () => {
  const singleNetSecondCrystal = createCrystalCircuit()
  singleNetSecondCrystal.push(
    {
      type: "source_component",
      source_component_id: "second_crystal",
      ftype: "simple_crystal",
      name: "Y2",
      frequency: 32768,
      pin_variant: "two_pin",
    },
    {
      type: "source_port",
      source_port_id: "y2_p1",
      source_component_id: "second_crystal",
      name: "pin1",
      pin_number: 1,
    },
    {
      type: "source_port",
      source_port_id: "y2_p2",
      source_component_id: "second_crystal",
      name: "pin2",
      pin_number: 2,
    },
    {
      type: "source_trace",
      source_trace_id: "y2_touch_lf_p",
      connected_source_port_ids: ["y2_p1"],
      connected_source_net_ids: ["net_p"],
    },
  )
  expect(() => convertCircuitJsonToSysConfig(singleNetSecondCrystal)).toThrow(
    /multiple crystals/,
  )

  const externalChipConflict = createCrystalCircuit()
  externalChipConflict.push(
    {
      type: "source_component",
      source_component_id: "ext_ic",
      ftype: "simple_chip",
      name: "U2",
    },
    {
      type: "source_port",
      source_port_id: "u2_drv",
      source_component_id: "ext_ic",
      name: "CLK_OUT",
      pin_number: 1,
      is_output: true,
    },
    {
      type: "source_trace",
      source_trace_id: "u2_to_lf_n",
      connected_source_port_ids: ["u2_drv"],
      connected_source_net_ids: ["net_n"],
    },
  )
  expect(() =>
    convertCircuitJsonToSysConfig(externalChipConflict, {
      source_component_id: "mcu",
    }),
  ).toThrow(/conflicting active or power\/ground pin/)
})
