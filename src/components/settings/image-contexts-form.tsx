"use client";

import { useActionState, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import {
  saveImageContexts,
  type EditableImageContext,
  type ImageContextState,
} from "@/app/actions/preferences";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/message";
import { cn } from "@/lib/utils";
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
    <form action={action}>
      <input type="hidden" name="contexts" value={serialized} />
      {contexts.map((context, index) => (
        <div
          key={context.id}
          className="flex h-[50px] items-center gap-1 border-b border-border focus-within:border-primary"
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
            className={cn(
              "border-b-0",
              context.archived && "text-muted line-through",
            )}
          />
          <button
            type="button"
            aria-label={`Move ${context.name} up`}
            disabled={index === 0 || pending}
            onClick={() => move(index, -1)}
            className="icon-button"
          >
            <ArrowUp aria-hidden className="size-4" />
          </button>
          <button
            type="button"
            aria-label={`Move ${context.name} down`}
            disabled={index === contexts.length - 1 || pending}
            onClick={() => move(index, 1)}
            className="icon-button"
          >
            <ArrowDown aria-hidden className="size-4" />
          </button>
          <Button
            type="button"
            variant="quiet"
            aria-label={`${context.archived ? "Restore" : "Archive"} ${context.name}`}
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
            className="w-16 justify-end"
          >
            {context.archived ? "Restore" : "Archive"}
          </Button>
        </div>
      ))}
      <div className="mt-3 flex flex-wrap items-center gap-x-6">
        <Button
          type="button"
          onClick={addContext}
          disabled={contexts.length >= 20 || pending}
        >
          Add a context
        </Button>
        <Button className="text-primary" disabled={!dirty || pending}>
          {pending ? "Saving…" : "Save contexts"}
        </Button>
        {state.status === "error" ? (
          <FormMessage tone="error">{state.message}</FormMessage>
        ) : state.status === "success" && !dirty ? (
          <FormMessage tone="success">{state.message}</FormMessage>
        ) : null}
      </div>
    </form>
  );
}
