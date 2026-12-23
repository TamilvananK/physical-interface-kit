import { Component, type ReactNode } from "react";
import { ui } from "./strings.ts";

type Props = { route: string; children: ReactNode };
type State = { route: string; failed: boolean };

/** Keeps the menu usable when a page fails, for example when its code can't be fetched. Leaving the page clears it. */
export class RouteBoundary extends Component<Props, State> {
  override state: State = { route: this.props.route, failed: false };
  static getDerivedStateFromProps({ route }: Props, state: State): State | null {
    return state.route === route ? null : { route, failed: false };
  }
  static getDerivedStateFromError(): Partial<State> {
    return { failed: true };
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <>
        <h1>{ui.loadFailed}</h1>
        <p role="alert">{ui.loadFailedHelp}</p>
        <button className="primary" onClick={() => window.location.reload()}>
          {ui.reloadPage}
        </button>
      </>
    );
  }
}
