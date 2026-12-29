"use client";

// Catches what the layout of the signed-in pages throws, such as Supabase
// being unreachable. `(app)/error.tsx` keeps the navigation for the others.
export { default } from "./(app)/error";
