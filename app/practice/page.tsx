"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { CHECKPOINTS, CATEGORIES } from "@/lib/checkpoints";
import { useProgressStore } from "@/lib/store";
import { CategoryCard } from "@/components/Path/CategoryCard";
import { trackEvent } from "@/lib/analytics";
import { ClassicPracticeBanner } from "@/components/Atlas/ClassicPracticeBanner";

function subscribeHydration() {
    return () => {};
}

export default function LearnPage() {
    const { hearts, streak, completedCheckpoints, unlockedLevels, checkStreak } = useProgressStore();
    const hasTrackedPageView = useRef(false);

    const mounted = useSyncExternalStore(subscribeHydration, () => true, () => false);

    useEffect(() => {
        checkStreak();
    }, [checkStreak]);

    useEffect(() => {
        if (!mounted || hasTrackedPageView.current) return;

        hasTrackedPageView.current = true;
        trackEvent("learn_page_viewed", {
            hearts,
            streak,
            unlocked_levels: unlockedLevels.length,
            completed_checkpoints: Object.keys(completedCheckpoints).length,
        });
    }, [mounted, hearts, streak, unlockedLevels.length, completedCheckpoints]);

    return (
        <div className="min-h-screen bg-black text-white pb-20 relative overflow-y-auto pt-8 custom-scrollbar">
            <div data-enter="fade" className="px-6 max-w-7xl mx-auto mb-6">
                <ClassicPracticeBanner />
            </div>

            <h1 className="sr-only">Classic practice</h1>

            {/* Progress lives in this browser, so the cards wait for it. */}
            {/* Category Grid (no entrance group: each card renders its story modal as a sibling) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 px-6 max-w-7xl mx-auto pb-20">
                {mounted && CATEGORIES.map((category) => {
                    const categoryCheckpoints = CHECKPOINTS.filter(c => c.category === category);
                    const completedCount = categoryCheckpoints.filter(c => completedCheckpoints[c.id]).length;

                    return (
                        <CategoryCard
                            key={category}
                            title={category}
                            checkpoints={categoryCheckpoints}
                            completedCount={completedCount}
                        />
                    );
                })}
            </div>
        </div>
    );
}
