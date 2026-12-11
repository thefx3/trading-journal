"use client";

import { useActionState, useState } from "react";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Check,
  LoaderCircle,
  Plus,
  RotateCcw,
} from "lucide-react";
import {
  saveImageContexts,
  type EditableImageContext,
  type ImageContextState,
} from "@/app/actions/preferences";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import type { ImageContext } from "@/types/database";

const INITIAL_STATE: ImageContextState = { status: "idle" };

function editable(contexts: ImageContext[]): EditableImageContext[] {
  return contexts.map(
    ({ id, name, legacy_type, position, archived }, index) => ({
      id,
      name,
      legacy_type,
      position: Number(position ?? index),
      archived,
    }),
  );
}

export function ImageContextsForm({ initial }: { initial: ImageContext[] }) {
  const [state, action, pending] = useActionState(
    saveImageContexts,
    INITIAL_STATE,
  );
  const [contexts, setContexts] = useState(() => editable(initial));
  const baseline = state.values ?? editable(initial);
  const serialized = JSON.stringify(
    contexts.map((context, position) => ({
      id: context.id,
      name: context.name.trim(),
      position,
      archived: context.archived,
    })),
  );
  const baselineSerialized = JSON.stringify(
    baseline.map((context, position) => ({
      id: context.id,
      name: context.name.trim(),
      position,
      archived: context.archived,
    })),
  );
  const activeCount = contexts.filter((context) => !context.archived).length;
  const dirty = serialized !== baselineSerialized;

  function move(index: number, offset: -1 | 1) {
    const target = index + offset;
    if (target < 0 || target >= contexts.length) return;
    setContexts((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target]!, next[index]!];
      return next;
    });
  }

  function addContext() {
    if (contexts.length >= 20) return;
    const names = new Set(
      contexts.map((context) => context.name.trim().toLocaleLowerCase()),
    );
    let suffix = 1;
    let name = "New context";
    while (names.has(name.toLocaleLowerCase())) {
      suffix += 1;
      name = `New context ${suffix}`;
    }
    setContexts((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        name,
        legacy_type: null,
        position: current.length,
        archived: false,
      },
    ]);
  }

  return (
    <form action={action} className="surface p-5 sm:p-6">
      <input type="hidden" name="contexts" value={serialized} />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-medium">Chart contexts</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
            Rename, order or archive the categories used to organize trade
            charts. Archived contexts remain attached to existing trades.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={addContext}
          disabled={contexts.length >= 20 || pending}
        >
          <Plus className="h-4 w-4" />
          Add context
        </Button>
      </div>
      <div className="mt-5 grid gap-2">
        {contexts.map((context, index) => (
          <div
            key={context.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border border-border bg-control/35 p-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]"
          >
            <Input
              aria-label={`Context ${index + 1}`}
              value={context.name}
              maxLength={40}
              disabled={pending}
              onChange={(event) =>
                setContexts((current) =>
                  current.map((item, itemIndex) =>
                    itemIndex === index
                      ? { ...item, name: event.target.value }
                      : item,
                  ),
                )
              }
              className={context.archived ? "text-subtle line-through" : ""}
            />
            <div className="flex items-center">
              <button
                type="button"
                aria-label={`Move ${context.name} up`}
                disabled={index === 0 || pending}
                onClick={() => move(index, -1)}
                className="icon-action disabled:opacity-25"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label={`Move ${context.name} down`}
                disabled={index === contexts.length - 1 || pending}
                onClick={() => move(index, 1)}
                className="icon-action disabled:opacity-25"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              disabled={pending || (!context.archived && activeCount === 1)}
              onClick={() =>
                setContexts((current) =>
                  current.map((item, itemIndex) =>
                    itemIndex === index
                      ? { ...item, archived: !item.archived }
                      : item,
                  ),
                )
              }
              className="inline-flex h-9 items-center justify-center gap-2 rounded-md px-2.5 text-xs text-muted transition hover:bg-control-hover hover:text-foreground disabled:opacity-35"
            >
              {context.archived ? (
                <RotateCcw className="h-3.5 w-3.5" />
              ) : (
                <Archive className="h-3.5 w-3.5" />
              )}
              {context.archived ? "Restore" : "Archive"}
            </button>
          </div>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div aria-live="polite" className="text-sm">
          {state.status === "error" ? (
            <span className="text-negative">{state.message}</span>
          ) : state.status === "success" && !dirty ? (
            <span className="inline-flex items-center gap-1.5 text-positive">
              <Check className="h-4 w-4" /> {state.message}
            </span>
          ) : null}
        </div>
        <Button variant="primary" disabled={!dirty || pending}>
          {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
          Save contexts
        </Button>
      </div>
    </form>
  );
}
