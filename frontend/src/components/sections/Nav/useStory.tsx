"use client";

// The Security menu features one story (a short write-up with a drawn cover). Like cal.com's
// AI menu, the first story is used for the server render and a random one is picked after
// mount (so it varies per visit without a hydration mismatch).
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { stories, type Story } from "./data";

const StoryContext = createContext<Story | undefined>(undefined);

export function StoryProvider({ children }: { children: ReactNode }) {
  const [index, setIndex] = useState(0);
  // Pick a random story once on the client.
  useEffect(() => {
    setIndex(Math.floor(Math.random() * stories.length));
  }, []);
  return <StoryContext.Provider value={stories[index]}>{children}</StoryContext.Provider>;
}

export const useStory = () => useContext(StoryContext);
