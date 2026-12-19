"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { TASK_LENGTH, TASK_LIMIT, taskText } from "@/lib/music/session";
import { updateStudio } from "@/lib/music/studio-store";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollFadeArea } from "@/components/markdown/scroll-container";
import { studioControl, studioField, studioMuted } from "./studio-styles";
import type { FormEvent } from "react";
import type { FocusTask } from "@/lib/music/session";
import type { StudioVariant } from "./studio-styles";

export function TodoList({ tasks, variant }: { tasks: FocusTask[]; variant: StudioVariant }) {
  const [input, setInput] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const panel = variant === "panel";

  useLayoutEffect(() => {
    if (confirmId !== null) confirmRef.current?.focus();
    else if (restoreFocus.current) {
      restoreFocus.current = false;
      inputRef.current?.focus();
    }
  }, [confirmId]);

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = taskText(input);
    if (text === null) {
      setNotice("Enter a task first.");
      inputRef.current?.focus();
      return;
    }
    if (tasks.length >= TASK_LIMIT) {
      setNotice("Task list is full. Remove a task to add another.");
      return;
    }
    const id = globalThis.crypto.randomUUID();
    const next = updateStudio((current) => current.tasks.length >= TASK_LIMIT ? current : ({
      ...current, tasks: [...current.tasks, { id, text, completed: false }],
    }));
    if (!next.tasks.some((task) => task.id === id)) {
      setNotice("Task list is full. Remove a task to add another.");
      return;
    }
    setInput("");
    setNotice("Task added.");
    inputRef.current?.focus();
  }

  function toggle(id: string) {
    updateStudio((current) => ({
      ...current,
      tasks: current.tasks.map((task) => task.id === id
        ? { ...task, completed: !task.completed }
        : task),
    }));
  }

  function finishRemoval(remove: boolean) {
    if (remove) {
      updateStudio((current) => ({
        ...current,
        tasks: current.tasks.filter(({ id }) => id !== confirmId),
      }));
      setNotice("Task removed.");
    }
    restoreFocus.current = true;
    setConfirmId(null);
  }

  const completed = tasks.filter((task) => task.completed).length;
  const list = tasks.length === 0 ? null : (
    <ul className={cn("divide-y", panel ? "divide-term-border" : "divide-border")}>
      {tasks.map((task) => (
        <li key={task.id} className="flex flex-wrap items-center gap-x-2 py-1">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Checkbox
              id={`lofi-task-${task.id}`}
              checked={task.completed}
              onCheckedChange={() => toggle(task.id)}
              className={cn(
                "size-11 shrink-0",
                panel
                  ? "rounded-none border-term-border data-[state=checked]:bg-term-surface " +
                    "data-[state=checked]:text-term-accent focus-visible:ring-term-accent " +
                    "ring-offset-term-bg"
                  : "border-input",
              )}
            />
            <label
              htmlFor={`lofi-task-${task.id}`}
              className={cn(
                "flex min-h-11 min-w-0 flex-1 cursor-pointer items-center text-sm",
                task.completed && cn("line-through", studioMuted(variant)),
              )}
            >
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {task.text}
              </span>
            </label>
          </div>
          {confirmId === task.id ? (
            <div className="flex gap-2">
              <button
                type="button"
                ref={confirmRef}
                aria-label={`Confirm removal of ${task.text}`}
                className={studioControl(variant)}
                onClick={() => finishRemoval(true)}
              >
                Remove?
              </button>
              <button
                type="button"
                className={studioControl(variant)}
                onClick={() => finishRemoval(false)}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              aria-label={`Remove ${task.text}`}
              className={studioControl(variant)}
              onClick={() => setConfirmId(task.id)}
            >
              <Trash2 aria-hidden="true" className="size-4" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
  return (
    <section
      aria-labelledby="lofi-tasks"
      className={panel ? "min-w-0 space-y-3" : "flex min-h-0 min-w-0 flex-1 flex-col gap-3"}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id="lofi-tasks" className={panel ? "text-sm font-medium" : "text-lg font-semibold"}>
          {panel ? "tasks" : "Session tasks"}
        </h2>
        <p className={cn("text-xs tabular-nums", studioMuted(variant))}>
          {completed} / {tasks.length} complete
        </p>
      </div>
      <form onSubmit={add} className="flex gap-2">
        <label className="sr-only" htmlFor="lofi-task-input">New task</label>
        <input
          ref={inputRef}
          id="lofi-task-input"
          value={input}
          onChange={(event) => { setInput(event.target.value); setNotice(""); }}
          maxLength={TASK_LENGTH}
          placeholder={panel ? "task description" : "What are you working on?"}
          className={cn("flex-1", studioField(variant))}
        />
        <button type="submit" className={studioControl(variant)}>Add task</button>
      </form>
      <p role="status" className={notice ? cn("text-xs", studioMuted(variant)) : "sr-only"}>{notice}</p>
      {list === null ? (
        <p className={cn("text-sm", studioMuted(variant))}>No tasks yet.</p>
      ) : panel ? list : (
        <ScrollFadeArea viewportClassName="max-h-[22rem] md:max-h-none">
          {list}
        </ScrollFadeArea>
      )}
    </section>
  );
}
