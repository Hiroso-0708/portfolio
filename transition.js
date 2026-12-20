
// htmlからlgt-curtainとlgt-waitingを取得
const curtain = document.querySelector(".lgt-curtain");
const waiting = document.querySelector(".lgt-waiting");

// 必要な要素が存在しない場合は処理を終了
if (!curtain || !waiting) {
    console.warn("ページ遷移用の要素が見つかりません。");
} else {

    // アニメーションの設定
    const duration = 500; // アニメーションの時間（ミリ秒）
    const hold = 300; // 幕を表示したまま待つ時間（ミリ秒）
    const ease = "cubic-bezier(0.65, 0, 0.35, 1)"; // アニメーションのイージング

    // data-transition属性を持つ全てを取得
    const links = document.querySelectorAll("[data-transition]");

    // アニメーションを控える設定か確認
    const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    // 新しいページを開いたときの処理
    const entering = sessionStorage.getItem("pageTransition");

    if (entering === "true") {
        // 保存した情報を削除
        sessionStorage.removeItem("pageTransition");

        curtain.style.visibility = "visible";
        curtain.style.transform = "translateY(0)";
        waiting.style.opacity = "1";

        if (reduceMotion) {
            curtain.style.visibility = "hidden";
        } else {
            curtain.animate(
                [
                    { transform: "translateY(0)" },
                    { transform: "translateY(-100%)" }
                ],
                {
                    duration,
                    easing: ease,
                    fill: "forwards"
                }
            ).finished.then(() => {
                curtain.style.visibility = "hidden";
                waiting.style.opacity = "0";
            }).catch(() => {});
        }
    }

    // リンクをクリックしたときの処理
    links.forEach(link => {
        link.addEventListener("click", async (e) => {

            // 新しいタブで開く操作などは通常どおり
            if (
                e.ctrlKey ||
                e.metaKey ||
                e.shiftKey ||
                e.altKey ||
                link.target === "_blank"
            ) {
                return;
            }

            // 同じページなら何もしない
            if (link.href === location.href) {
                return;
            }

            e.preventDefault();

            if (reduceMotion) {
                location.href = link.href;
                return;
            }

            // 遷移先で幕を上へ抜くためのフラグ
            sessionStorage.setItem("pageTransition", "true");

            curtain.style.visibility = "visible";

            const curtainAnimation = curtain.animate(
                [
                    { transform: "translateY(100%)" },
                    { transform: "translateY(0)" }
                ],
                {
                    duration,
                    easing: ease,
                    fill: "forwards"
                }
            );

            // 待機アニメーションを開始
            const waitingAnimation = waiting.animate(
                [
                    {
                        opacity: 0,
                        transform: "translateY(12px)"
                    },
                    {
                        opacity: 1,
                        transform: "translateY(0)"
                    }
                ],
                {
                    duration: duration * 0.6,
                    delay: duration * 0.5,
                    easing: "ease-out",
                    fill: "both"
                }
            );

            try {
                await Promise.all([
                    curtainAnimation.finished,
                    waitingAnimation.finished
                ]);

                await new Promise(resolve => setTimeout(resolve, hold));

                location.href = link.href;

            } catch (error) {
                // アニメーションが中断された場合は遷移フラグを解除
                sessionStorage.removeItem("pageTransition");
            }
        });
    });

    // ブラウザの戻る・進む操作でページが復元されたとき
    window.addEventListener("pageshow", (event) => {

        const navigation = performance.getEntriesByType("navigation")[0];
        const isBackForward = navigation?.type === "back_forward";

        if (event.persisted || isBackForward) {

            // 遷移状態をリセット
            sessionStorage.removeItem("pageTransition");

            // CSS側の表示状態も解除
            document.documentElement.classList.remove("transition-pending");

            // 実行中のアニメーションを停止
            curtain.getAnimations().forEach(animation => {
                animation.cancel();
            });

            waiting.getAnimations().forEach(animation => {
                animation.cancel();
            });

            // 幕を初期状態に戻す
            curtain.style.visibility = "hidden";
            curtain.style.transform = "translateY(100%)";
            waiting.style.opacity = "0";
        }
    });
}
