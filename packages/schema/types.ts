/* Generated from pid-0.1.schema.json by npm run types:generate. */

export interface PID {
  schemaVersion: "0.1.0";
  packageVersion: string;
  device: {
    id: string;
    manufacturer: string;
    model: string;
    variant: string;
    category: "demo" | "remote" | "printer" | "washer";
    /**
     * @minItems 1
     * @maxItems 12
     */
    locales: string[];
    defaultLocale: string;
  };
  /**
   * @minItems 1
   * @maxItems 40
   */
  sources: Source[];
  /**
   * @minItems 1
   * @maxItems 20
   */
  panels: Panel[];
  /**
   * @minItems 1
   * @maxItems 200
   */
  controls: Control[];
  /**
   * @minItems 1
   * @maxItems 200
   */
  states: {
    id: string;
    label: Localized;
  }[];
  /**
   * @minItems 1
   * @maxItems 30
   */
  workflows: Workflow[];
}
export interface Source {
  id: string;
  kind: "original-demo" | "manufacturer-manual" | "device-observation" | "original-contributor-material";
  title: string;
  locator: string;
  license: string;
  url?: string;
}
export interface Panel {
  id: string;
  label: Localized;
  asset: string;
  width: number;
  height: number;
  alt: Localized;
  /**
   * @minItems 1
   * @maxItems 40
   */
  sourceIds: string[];
  license: string;
}
export interface Localized {
  [k: string]: string;
}
export interface Control {
  id: string;
  panelId: string;
  kind: "button" | "dial" | "switch" | "display" | "indicator" | "touchscreen-region" | "label";
  label: Localized;
  description: Localized;
  location: Localized;
  bounds: Bounds;
  /**
   * @minItems 1
   * @maxItems 40
   */
  sourceIds: string[];
}
export interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Workflow {
  id: string;
  title: Localized;
  risk: "demo" | "routine-low-risk";
  /**
   * @minItems 0
   * @maxItems 20
   */
  prerequisites: Localized[];
  /**
   * @minItems 1
   * @maxItems 40
   */
  sourceIds: string[];
  initialState: string;
  startStepId: string;
  /**
   * @minItems 1
   * @maxItems 50
   */
  steps: Step[];
  safeStop?: StopHelp;
}
export interface Step {
  id: string;
  fromState: string;
  toState: string;
  /**
   * @minItems 1
   * @maxItems 200
   */
  controlIds: string[];
  instruction: Localized;
  expectedObservation: Localized;
  /**
   * @minItems 1
   * @maxItems 40
   */
  sourceIds: string[];
  onConfirmed:
    | {
        kind: "step";
        stepId: string;
      }
    | {
        kind: "finish";
      }
    | {
        kind: "stop";
      };
  onMismatch: {
    kind: "stop";
  };
  ifDifferent?: StopHelp;
}
export interface StopHelp {
  text: Localized;
  /**
   * @minItems 1
   * @maxItems 40
   */
  sourceRefs: string[];
}
