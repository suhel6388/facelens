"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, FolderPlus, ImagePlus, Search } from "lucide-react";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, cn } from "@app/ui";

export interface SearchQuickGuideProps {
  hasCollection: boolean;
  hasEnrolledImages: boolean;
  hasSearches: boolean;
  firstCollectionId?: string;
}

export function SearchQuickGuide({
  hasCollection,
  hasEnrolledImages,
  hasSearches,
  firstCollectionId,
}: SearchQuickGuideProps) {
  const steps = [
    {
      step: 1,
      title: "Create a private collection",
      description: "Set up an authorized collection with a documented purpose.",
      done: hasCollection,
      href: "/collections",
      cta: hasCollection ? "Manage collections" : "Create collection",
      icon: FolderPlus,
    },
    {
      step: 2,
      title: "Add reference images",
      description: "Drag & drop authorized images to compare against.",
      done: hasEnrolledImages,
      href: firstCollectionId ? `/collections/${firstCollectionId}` : "/collections",
      cta: hasEnrolledImages ? "Add more images" : "Upload images",
      icon: ImagePlus,
    },
    {
      step: 3,
      title: "Run an image search",
      description: "Upload a query image and view ranked similarity estimates.",
      done: hasSearches,
      href: "/search/new",
      cta: "Start search",
      icon: Search,
    },
  ];

  return (
    <Card className="border-secondary/30 bg-gradient-to-br from-card to-surface">
      <CardHeader className="pb-3">
        <CardTitle>How to Search Images in 3 Easy Steps</CardTitle>
        <CardDescription>
          Follow these steps to set up your private collection and run your first visual similarity
          comparison.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 md:grid-cols-3">
        {steps.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.step}
              className={cn(
                "flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors",
                item.done ? "border-success/40 bg-success/5" : "border-border bg-surface/80",
              )}
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                    <Icon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    Step {item.step}
                  </span>
                  {item.done ? (
                    <CheckCircle2 className="h-4 w-4 text-success" aria-label="Completed" />
                  ) : null}
                </div>
                <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                <p className="text-xs leading-relaxed text-muted">{item.description}</p>
              </div>
              <Button variant={item.done ? "secondary" : "primary"} size="sm" asChild>
                <Link href={item.href}>{item.cta}</Link>
              </Button>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
