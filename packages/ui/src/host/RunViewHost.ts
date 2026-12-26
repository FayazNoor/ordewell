import type { RunView, SessionMessage } from '@ordewell/core';
import { EMPTY_RUN, reduceRun } from '@ordewell/core/plan-utils';
import type { HostToWebview } from '../shared/protocol';

/**
 * The run the chat webview draws (#S8c), held on the host: every
 * `SessionMessage` folds through core's `reduceRun` here, and the webview only
 * ever mirrors the result. A webview that joins mid-run is sent the session's
 * `runSnapshot()` through `adopt`, so a task blocked on a runner approval — or
 * waiting at a checkpoint — is drawn without waiting for the next update.
 */
export class RunViewHost {
  private view: RunView = EMPTY_RUN;

  constructor(private readonly post: (msg: HostToWebview) => void) {}

  get current(): RunView {
    return this.view;
  }

  receive(msg: SessionMessage): void {
    this.show(reduceRun(this.view, msg));
  }

  /** What a client that had folded every message would hold, for one that joins now. */
  adopt(view: RunView): void {
    this.show(view);
  }

  reset(): void {
    this.show(EMPTY_RUN);
  }

  /**
   * A new run is starting on a plan whose last one left its cards up: drop the
   * previous run's handoff and merge cards while leaving per-task isolation
   * marks alone. Only `run_closed` from core removes those marks, since a new
   * run's status updates carry only the tasks whose status moved.
   */
  clearIsolation(): void {
    if (this.view.handoff === null && this.view.mergeResult === null && this.view.runMerge === null) return;
    this.show({ ...this.view, handoff: null, mergeResult: null, runMerge: null });
  }

  private show(view: RunView): void {
    if (view === this.view) return;
    this.view = view;
    this.post({ type: 'runView', view });
  }
}
