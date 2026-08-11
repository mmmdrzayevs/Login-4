const containerEl = document.querySelector('.container');
const checkboxEl = document.querySelector('.form-container .form-row input[type="checkbox"]');
const nameEl = document.querySelector('.form-container .form-row input[name="name"]');
const emailEl = document.querySelector('.form-container .form-row input[name="email"]');
const submitBtn = document.querySelector('.form-container .form-row input[type="submit"]');

const sprayer = document.querySelector('.sprayer');
const sprayHandContainer = document.querySelector('.spray-hand-container');
const sprayLines = Array.from(document.querySelectorAll('.spray-line'));
const sprayBubbles = Array.from(document.querySelectorAll('.spray-bubble'));

const pushingHand = document.querySelector('.pushing-hand');
const sprayerHead = document.querySelector('.sprayer-head');
const gearsContainer = document.querySelector('svg .gears');
const gearConnector = document.querySelector('.gear-connector');

const pullSystemContainer = document.querySelector('.pull-system');

const checkboxPullLine = document.querySelector('.checkbox-pull-line');
const checkboxPullCircle = document.querySelector('.checkbox-pull-circle');
const btnPullLine = document.querySelector('.submit-btn-connector');
const btnHandlerCircle = document.querySelector('.submit-btn-circle');

const spiralContainer = document.querySelector('.spiral-container');
const weightBigContainer = document.querySelector('.weight-big-container');

const scalesContainer = document.querySelector('.scales-container');
const scalesLine = document.querySelector('.scales-moving-line');
const weightBig = document.querySelector('.weight-big');
const spiralPath = document.querySelector('.spiral-path');

const carContainer = document.querySelector('.car-container');
const car = document.querySelector('.car');
const carInclineWrapper = document.querySelector('.car-container g');
const timingChains = Array.from(document.querySelectorAll('.timing-chain'));
const reelsConnector = document.querySelector('.reels-connector');
const carWeightConnector = document.querySelector('.car-weight-connector');

const grabbingHand = document.querySelectorAll('.grabbing-hand');
const grabbingHandOpenFingers = Array.from(document.querySelectorAll('.grabbing-hand-finger-open'));
const grabbingHandClosedFingers = Array.from(document.querySelectorAll('.grabbing-hand-finger-closed'));


layoutPreparation();
scaleToFit();
window.onresize = scaleToFit;

function scaleToFit() {
    const h = 800;

    if (window.innerHeight < h) {
        gsap.set(containerEl, {
            scale: window.innerHeight / h,
            transformOrigin: "50% 75%"
        })
    } else {
        // BUG FIX: pəncərə yenidən böyüdüldükdə miqyas 1-ə qaytarılmırdı,
        // səhnə balaca ölçüdə "ilişib" qalırdı
        gsap.set(containerEl, {
            scale: 1,
            transformOrigin: "50% 75%"
        })
    }

}


let sprayRepeatCounter = 0;
const state = {
    handClosed: false,
    sumbitBtnOnPlace: false,
    sumbitBtnTextOpacity: 0,
    pullProgress: 0
}
let nameValid = false;
let emailValid = false;

const emailTl = createEmailTl();
const gearsTls = createGearsTimelines();

// BUG FIX: əvvəlki kod "pulling timeline"-i yalnız checkbox dəyişəndə yaradırdı.
// Əl (grabbing-hand) email doğrulandıqda/doğrulanmadıqda bağlanıb-açılır, amma bu
// dəyişiklik "submit" düyməsini çəkən sistemi YENİLƏMİRDİ. Nəticədə, məsələn,
// checkbox əvvəlcədən işarələnibsə və sonra email düzgün yazılırsa, düymə heç vaxt
// öz yerinə "sürüşmürdü". İndi hər iki hadisə (checkbox + əl vəziyyəti) eyni
// funksiya vasitəsilə sinxron saxlanılır və köhnə timeline əvvəlcə "kill" edilir
// ki, iki timeline eyni anda bir-biri ilə "döyüşməsin".
let pullingTl = null;

function syncPullingTimeline() {
    if (pullingTl) {
        pullingTl.kill();
    }
    pullingTl = createPullingTimeline(state.handClosed, checkboxEl.checked);
}

syncPullingTimeline();

checkboxEl.addEventListener('change', () => {
    syncPullingTimeline();
})

nameEl.addEventListener('input', () => {
    nameValid = nameEl.value.length > 3;
    updateStep("name", nameValid);
    if (nameValid) {
        nameEl.classList.add("valid");
        pulseValid(nameEl);
        // BUG FIX: köhnə kod yalnız "tl.paused()" olub-olmamasına baxırdı. Amma
        // "yavaşlama" tween-i hələ getdikcə (timeScale 1-dən 0-a enərkən) tl hələ
        // "paused" olmurdu, ona görə input yenidən "valid" olanda heç nə baş
        // vermirdi və dişli çarxlar sonda dayanırdı. İndi aktiv timeScale tween-i
        // də yoxlanılır.
        gearsTls.forEach(tl => {
            if (tl.paused() || gsap.isTweening(tl)) {
                gsap.killTweensOf(tl);
                tl.play();
                gsap.fromTo(tl, {
                    timeScale: 0
                }, {
                    timeScale: 1
                })
            }
        })
    } else {
        nameEl.classList.remove("valid");
        gearsTls.forEach(tl => {
            if (!tl.paused()) {
                gsap.killTweensOf(tl);
                gsap.to(tl, {
                    timeScale: 0,
                    onComplete: () => {
                        tl.pause();
                    }
                })
            }
        })
        sprayRepeatCounter = 0;
        gsap.to(submitBtn, {
            duration: .3,
            color: "rgba(255, 255, 255, " + 0 + ")"
        })
    }
})

emailEl.addEventListener('input', () => {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    emailValid = emailRegex.test(emailEl.value);
    updateStep("email", emailValid);
    if (emailValid) {
        emailTl.play();
        emailEl.classList.add("valid");
        pulseValid(emailEl);
    } else {
        emailTl.reverse();
        emailEl.classList.remove("valid");
    }
})

checkboxEl.addEventListener('change', () => {
    updateStep("agree", checkboxEl.checked);
});

// YENİ FUNKSİYA: Enter düyməsi ilə formu göndərmək (ad/email sahələrindən)
[nameEl, emailEl].forEach(input => {
    input.addEventListener('keydown', (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            submitBtn.click();
        }
    })
})

submitBtn.addEventListener('click', () => {
    if (emailValid && checkboxEl.checked && nameValid && sprayRepeatCounter > 1) {
        gsap.to("svg > *", {
            duration: .1,
            opacity: 0,
            stagger: {
                each: 0.03,
                from: 'random',
                ease: 'none',
            }
        })
        gsap.to(".form-row", {
            delay: .4,
            duration: .1,
            opacity: 0,
            stagger: .1
        })

        // YENİ FUNKSİYA: uğurlu göndərmədən sonra konfeti + təbrik mesajı + reset düyməsi
        showSuccessMessage();
        spawnConfetti();
    } else {
        // YENİ FUNKSİYA: şərtlər tamamlanmadan "submit" düyməsinə basılanda
        // forma yüngülcə "silkələnir" ki, istifadəçiyə bunun hələ hazır
        // olmadığını hiss etdirsin
        shakeForm();
    }
})

function pulseValid(el) {
    // YENİ FUNKSİYA: input doğru olanda balaca "pulse" effekti - müsbət
    // əks-əlaqə (positive feedback) verir
    gsap.killTweensOf(el);
    gsap.fromTo(el, {
        scale: 1.03
    }, {
        scale: 1,
        duration: .35,
        ease: "elastic.out(1, .5)",
        transformOrigin: "center center"
    });
}

function shakeForm() {
    gsap.killTweensOf(".form-container");
    gsap.fromTo(".form-container", {
        x: -6
    }, {
        x: 0,
        duration: .06,
        repeat: 5,
        yoyo: true,
        ease: "power1.inOut",
        clearProps: "x"
    });
}

function updateStep(stepName, isValid) {
    // YENİ FUNKSİYA: yuxarıdakı 3 addımlıq göstərici (Ad / E-mail / Şərt)
    const dot = document.querySelector('.step[data-step="' + stepName + '"] .step-dot');
    const check = document.querySelector('.step[data-step="' + stepName + '"] .step-check');
    if (!dot || !check) return;

    if (isValid) {
        dot.classList.add("done");
        gsap.killTweensOf(check);
        gsap.to(check, {
            opacity: 1,
            scale: 1,
            duration: .4,
            ease: "back.out(3)"
        });
    } else {
        dot.classList.remove("done");
        gsap.killTweensOf(check);
        gsap.to(check, {
            opacity: 0,
            scale: .4,
            duration: .25,
            ease: "power1.in"
        });
    }
}

function showSuccessMessage() {
    const el = document.querySelector('.success-message');
    const circle = document.querySelector('.success-check-circle');
    const mark = document.querySelector('.success-check-mark');
    const text = document.querySelector('.success-text');
    const resetBtn = document.querySelector('.reset-btn');
    if (!el) return;

    gsap.timeline({delay: .9})
        .set(el, {display: "block"})
        .fromTo(el, {
            opacity: 0,
            y: 12
        }, {
            opacity: 1,
            y: 0,
            duration: .5,
            ease: "power2.out"
        })
        // dairə cızılır, sonra "tick" işarəsi
        .to(circle, {
            strokeDashoffset: 0,
            duration: .55,
            ease: "power2.out"
        }, "-=.25")
        .to(mark, {
            strokeDashoffset: 0,
            duration: .35,
            ease: "power2.out"
        }, "-=.15")
        .fromTo(text, {
            opacity: 0,
            y: 6
        }, {
            opacity: 1,
            y: 0,
            duration: .35
        }, "-=.1")
        .fromTo(resetBtn, {
            opacity: 0,
            y: 6
        }, {
            opacity: 1,
            y: 0,
            duration: .35,
            onComplete: () => {
                gsap.set(resetBtn, {clearProps: "opacity,transform"});
                resetBtn.style.opacity = 1;
            }
        }, "-=.15");
}

function spawnConfetti() {
    // YENİ FUNKSİYA: uğurlu göndərmədən sonra rəngli konfeti partlayışı
    const colors = ["#111111", "#666666", "#999999", "#c9a44c", "#3d5afe"];
    const count = 28;
    const fragment = document.createDocumentFragment();
    const pieces = [];

    for (let i = 0; i < count; i++) {
        const piece = document.createElement('div');
        piece.className = 'confetti-piece';
        piece.style.backgroundColor = colors[i % colors.length];
        fragment.appendChild(piece);
        pieces.push(piece);
    }
    document.body.appendChild(fragment);

    pieces.forEach(piece => {
        const angle = Math.random() * Math.PI * 2;
        const distance = 120 + Math.random() * 220;
        const x = Math.cos(angle) * distance;
        const y = Math.sin(angle) * distance - 60;

        gsap.fromTo(piece, {
            x: 0,
            y: 0,
            opacity: 1,
            scale: .6 + Math.random() * .8,
            rotation: 0
        }, {
            x: x,
            y: y + 260,
            opacity: 0,
            rotation: (Math.random() > .5 ? 1 : -1) * (200 + Math.random() * 360),
            duration: 1.4 + Math.random() * .6,
            delay: 1 + Math.random() * .2,
            ease: "power1.out",
            onComplete: () => piece.remove()
        });
    });
}

// YENİ FUNKSİYA: "Yenidən başla" düyməsi formu təzədən ilkin vəziyyətə qaytarır
const resetBtnEl = document.getElementById('reset-btn');
if (resetBtnEl) {
    resetBtnEl.addEventListener('click', () => {
        location.reload();
    })
}

/* ==================================================================
   YENİ FUNKSİYA: Tema düyməsi (Sun / Moon) — animasiyalı dark mode
   ================================================================== */
(function initThemeToggle() {
    const toggleBtn = document.getElementById('theme-toggle');
    const tooltip = document.querySelector('.theme-toggle-tip');
    if (!toggleBtn) return;

    const iconSvg = toggleBtn.querySelector('.theme-toggle-svg');
    const rayLines = Array.from(toggleBtn.querySelectorAll('.theme-toggle-rays line'));
    const body = toggleBtn.querySelector('.theme-toggle-body');
    const craters = Array.from(toggleBtn.querySelectorAll('.theme-toggle-craters circle'));
    const stars = Array.from(toggleBtn.querySelectorAll('.theme-toggle-stars circle'));

    // BUG FIX: əvvəlki versiya "dark-theme" class-ını yalnız <body>-ə əlavə
    // edirdi. <body>-in bütün övladları position:fixed/absolute olduğu üçün
    // body-nin real hündürlüyü demək olar 0-dır və onun background-u heç vaxt
    // görünmür — səhifənin əsl fonu <html> elementindən gəlir. Nəticədə tema
    // dəyişəndə mətn/ikonlar tünd rəngə keçirdi, amma FON açıq qalırdı və hər
    // şey "yarımçıq qırıq" görünürdü. İndi class <html> elementinə əlavə olunur.
    let isDark = document.documentElement.classList.contains('dark-theme');
    let animating = false;

    function setTooltip() {
        if (tooltip) tooltip.textContent = isDark ? "İşıqlı rejim" : "Qaranlıq rejim";
    }
    setTooltip();

    // sistem tərcihi tünd rejimdədirsə, səhifə ilk açılanda ona uyğunlaş
    if (!isDark && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        isDark = true;
        document.documentElement.classList.add('dark-theme');
        gsap.set(rayLines, {scale: 0, opacity: 0, transformOrigin: "50% 50%"});
        gsap.set(body, {attr: {r: 12}});
        gsap.set(craters, {opacity: 1});
        gsap.set(stars, {opacity: .8});
        setTooltip();
    }

    // ulduzlar üçün yüngül "sayrışma" loopu
    const twinkle = gsap.to(stars, {
        opacity: () => .3 + Math.random() * .7,
        duration: () => 1 + Math.random() * 1.4,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        stagger: {each: .18, from: "random"}
    });
    if (isDark) {
        twinkle.play();
    } else {
        twinkle.pause();
    }

    toggleBtn.addEventListener('click', () => {
        if (animating) return;
        animating = true;
        isDark = !isDark;

        document.documentElement.classList.toggle('dark-theme', isDark);
        setTooltip();

        const tl = gsap.timeline({
            defaults: {ease: "power2.inOut"},
            onComplete: () => {
                animating = false;
            }
        });

        // ikon fırlanır və "morph" olunur
        tl.to(iconSvg, {
            rotation: isDark ? 200 : -200,
            duration: .6,
            ease: "back.inOut(1.6)",
            transformOrigin: "50% 50%"
        }, 0);

        if (isDark) {
            // Günəş -> Ay: şüalar geri çəkilir, kraterlər görünür, ulduzlar yanır
            tl.to(rayLines, {
                scale: 0,
                opacity: 0,
                duration: .35,
                stagger: .02,
                transformOrigin: "50% 50%"
            }, 0)
                .to(body, {
                    attr: {r: 12},
                    duration: .4
                }, .1)
                .to(craters, {
                    opacity: 1,
                    duration: .3,
                    stagger: .05
                }, .35)
                .to(stars, {
                    opacity: .8,
                    duration: .4,
                    stagger: .04,
                    onComplete: () => twinkle.play()
                }, .3);
        } else {
            // Ay -> Günəş: ulduzlar sönür, kraterlər gizlənir, şüalar geri çıxır
            twinkle.pause();
            tl.to(stars, {
                opacity: 0,
                duration: .25,
                stagger: .02
            }, 0)
                .to(craters, {
                    opacity: 0,
                    duration: .2
                }, 0)
                .to(body, {
                    attr: {r: 13.5},
                    duration: .4
                }, .1)
                .to(rayLines, {
                    scale: 1,
                    opacity: 1,
                    duration: .4,
                    stagger: .03,
                    transformOrigin: "50% 50%"
                }, .25);
        }
    })
})();


function layoutPreparation() {
    gsap.set(pullSystemContainer, {
        x: 375,
        y: 646
    })
    gsap.set(sprayHandContainer, {
        x: 700,
        y: 621
    })
    gsap.set(sprayer, {
        x: -59.5,
        y: 53
    })
    gsap.set(carContainer, {
        x: 190,
        y: 802,
    })
    gsap.set(scalesContainer, {
        x: 170,
        y: 710,
    })
    gsap.set(grabbingHand, {
        x: 297,
        y: 830
    })
    gsap.set(grabbingHandClosedFingers, {
        opacity: 0
    })
    gsap.set(spiralContainer, {
        x: 305,
        y: 435,
        svgOrigin: "14 14",
        scaleX: -1,
    })
    gsap.set(weightBigContainer, {
        x: 305,
        y: 435,
    })
    gsap.set(submitBtn, {
        color: "rgba(255, 255, 255, " + 0 + ")"
    })
    gsap.set([sprayLines, sprayBubbles], {
        opacity: 0
    })
    gsap.set(timingChains[0], {
        attr: {
            "stroke-width": "5",
            "stroke-dasharray": "0 12",
        }
    })
    gsap.set(timingChains[1], {
        attr: {
            "stroke-width": "5",
            "stroke-dasharray": "0 12",
        }
    })
    gsap.set(checkboxPullLine, {
        attr: {
            y1: -105,
            y2: 44
        }
    });
    gsap.set(submitBtn, {
        transformOrigin: "100% 0%",
        rotation: -90
    })
    gsap.set(checkboxPullCircle, {
        y: 44
    });
}

function updateSpiralPath(centerX, centerY, radius, coils, points, offset) {
    let path = "";
    let thetaMax = coils * 2 * Math.PI;
    const awayStep = radius / thetaMax;
    const chord = 2 * Math.PI / points;
    thetaMax -= offset * points * chord;

    for (let theta = 0; theta <= thetaMax; theta += chord) {
        const away = awayStep * theta;
        const x = centerX + Math.cos(theta) * away;
        const y = centerY + Math.sin(theta) * away;

        if (theta === 0) {
            path += `M${x},${y}`;
        } else {
            const prevAway = awayStep * (theta - chord);
            const arcRadius = (away + prevAway) / 2;
            path += ` A${arcRadius},${arcRadius} 0 0,1 ${x},${y}`;
        }
    }

    const outerAngle = thetaMax + .5 * Math.PI;
    const outerLength = 50 + 25 * offset
    const endPoint = [
        Math.cos(outerAngle) * outerLength,
        Math.sin(outerAngle) * outerLength,
    ]
    path += (' l' + endPoint[0] + ',' + endPoint[1]);

    gsap.set(spiralPath, {
        attr: {
            d: path
        },
    })
    gsap.set(weightBig, {
        x: -47 + 3 * offset,
        y: 12 + outerLength
    })
}

function createEmailTl() {
    const spiralTurnsNumber = 8;
    const spiralProgress = {v: 0}
    const hammerTimeStart = 1.85;
    const fingersDelay = .5;
    const fingersTimeDelta = .03;
    const tl = gsap.timeline({
        paused: true,
        defaults: {
            ease: "none",
            duration: 2
        },
        onUpdate: () => {
            updateSpiralPath(14, 14, 45, 17, 200, spiralTurnsNumber * spiralProgress.v);
        },
    })
        .to(spiralProgress, {
            v: 1
        }, 0)
        .to(spiralContainer, {
            rotation: -spiralTurnsNumber * 360,
        }, 0)

        .fromTo(scalesLine, {
            rotation: -20,
            svgOrigin: "92 20"
        }, {
            duration: .15,
            rotation: -1,
            svgOrigin: "92 20"
        }, hammerTimeStart)

        .fromTo(timingChains[0], {
            attr: {
                "stroke-dashoffset": 2
            }
        }, {
            duration: .15,
            attr: {
                "stroke-dashoffset": 20
            }
        }, hammerTimeStart)
        .fromTo(timingChains[1], {
            attr: {
                "stroke-dashoffset": 24
            }
        }, {
            duration: .15,
            attr: {
                "stroke-dashoffset": 6
            }
        }, hammerTimeStart)
        .to(reelsConnector, {
            duration: .15,
            y: 18
        }, hammerTimeStart)
        .to(carWeightConnector, {
            duration: .15,
            y: -18
        }, hammerTimeStart)
        .to(carInclineWrapper, {
            duration: .15,
            rotation: 6,
            svgOrigin: "120 93"
        }, hammerTimeStart)
        .fromTo(car, {
            x: -50,
        }, {
            duration: .6,
            x: 95,
            ease: "power2.in",
        }, hammerTimeStart)
    for (let i = 0; i < 5; i++) {
        tl
            .set(grabbingHandOpenFingers[i], {
                opacity: 0
            }, hammerTimeStart + fingersDelay + fingersTimeDelta * (i + 1))
            .set(grabbingHandClosedFingers[i], {
                opacity: 1
            }, hammerTimeStart + fingersDelay + fingersTimeDelta * (i + 1))
    }
    tl
        .fromTo(state, {
            handClosed: false
        }, {
            duration: .01,
            handClosed: true,
            // BUG FIX: əl bağlandıqda/açıldıqda (irəli və geri yönlərdə) "pulling"
            // sistemini yenidən sinxronlaşdırırıq ki, checkbox artıq işarələnmiş
            // olsa belə, düymə düzgün "tutulsun"
            onComplete: () => syncPullingTimeline(),
            onReverseComplete: () => syncPullingTimeline()
        }, ">")
        .to(grabbingHand, {
            duration: fingersTimeDelta * 5,
            x: "+=20"
        }, hammerTimeStart + fingersDelay)

    tl.progress(0.001);

    return tl;
}

function createGearsTimelines() {
    const tls = []

    const params = {
        baseSize: 15,
        pitch: 11,
        teethCurve: .6,
        startPos: {x: 634, y: 389},
        speed: .2
    }
    const data = [{
        angle: 0, teethNumber: 10, hasHole: true
    }, {
        angle: -.5, teethNumber: 32, hasHole: true
    }, {
        angle: 1.65, teethNumber: 12, hasHole: false
    }];

    const handleRadius = 14;

    const gears = [];
    data.forEach((d, dIdx) => {

        const radius = (d.teethNumber * params.baseSize) / (2 * Math.PI);
        let x, y, startAngle;

        if (dIdx === 0) {
            startAngle = 0;
            x = params.startPos.x;
            y = params.startPos.y;
        } else {
            const parent = gears[dIdx - 1];

            const size = parent.teethNumber / d.teethNumber;

            x = parent.center.x + Math.cos(d.angle) * (parent.radius + radius);
            y = parent.center.y + Math.sin(d.angle) * (parent.radius + radius);

            startAngle = (1 + size) * d.angle - size * parent.angle;
        }


        const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        gearsContainer.appendChild(group);
        group.appendChild(path);

        const gear = {
            idx: dIdx,
            center: {x, y},
            radius,
            angle: startAngle,
            teethNumber: d.teethNumber,
            hasHole: d.hasHole,
            toothAngle: 2 * Math.PI / d.teethNumber,
            toothCurveAngle: params.teethCurve / d.teethNumber,
            group
        }


        const rOut = gear.radius + .25 * params.pitch;
        const rIn = rOut - .75 * params.pitch;
        let pathD = "M" + (gear.center.x + Math.cos(gear.angle - gear.toothAngle + gear.toothCurveAngle) * rOut) + ", " + (gear.center.y + Math.sin(gear.angle - gear.toothAngle + gear.toothCurveAngle) * rOut) + " ";
        for (let a = gear.angle; a < (gear.angle + 2 * Math.PI - .5 * gear.toothAngle); a += gear.toothAngle) {
            const pa = (a - .5 * gear.toothAngle);
            pathD += ("L" + (gear.center.x + Math.cos(pa - gear.toothCurveAngle) * rOut) + ", " + (gear.center.y + Math.sin(pa - gear.toothCurveAngle) * rOut) + " ");
            pathD += ("L" + (gear.center.x + Math.cos(pa) * rIn) + ", " + (gear.center.y + Math.sin(pa) * rIn) + " ");
            pathD += ("L" + (gear.center.x + Math.cos(a) * rIn) + ", " + (gear.center.y + Math.sin(a) * rIn) + " ");
            pathD += ("L" + (gear.center.x + Math.cos(a + gear.toothCurveAngle) * rOut) + ", " + (gear.center.y + Math.sin(a + gear.toothCurveAngle) * rOut) + " ");
        }

        if (gear.hasHole) {
            const holeRadius = .5 * rIn;
            pathD += ("M" + (gear.center.x - holeRadius) + ", " + (gear.center.y) + " ");
            pathD += `A ${holeRadius} ${holeRadius} 1 1 0 ${gear.center.x + holeRadius} ${gear.center.y}`;
            pathD += `A ${holeRadius} ${holeRadius} 1 1 0 ${gear.center.x - holeRadius} ${gear.center.y}`;

            // YENİ FUNKSİYA: ən böyük çarxın (32 dişli) halqası üzərində
            // "SƏİD" sözü dövr edir — çarx fırlandıqca söz də onunla fırlanır,
            // çünki eyni <g> (gear.group) daxilinə əlavə olunur.
			if (dIdx == 1) {
				const textRadius = (holeRadius + rIn) / 2;
				const textPathId = "gear-ring-text-path";

				const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
				const ringPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
				ringPath.setAttribute("id", textPathId);
				ringPath.setAttribute("d", 
					"M " + (gear.center.x - textRadius) + ", " + gear.center.y + " " +
					"A " + textRadius + ", " + textRadius + " 0 1,1 " + (gear.center.x + textRadius) + ", " + gear.center.y + " " +
					"A " + textRadius + ", " + textRadius + " 0 1,1 " + (gear.center.x - textRadius) + ", " + gear.center.y + " "
				);

				defs.appendChild(ringPath);
				group.appendChild(defs);

				const svgNS = "http://www.w3.org/2000/svg";
				const textEl = document.createElementNS(svgNS, "text");
				textEl.setAttribute("class", "gear-ring-text");
				
				// 🔽 BURADA ŞRİFT ÖLÇÜSÜ: .32 rəqəmini dəyiş (böyük/kiçik üçün)
				textEl.setAttribute("font-size", Math.max(9, textRadius * .25)); 
				textEl.setAttribute("font-family", "Stolb serif");
				textEl.setAttribute("font-weight", "bold");
				textEl.setAttribute("font-style", "normal");
				textEl.setAttribute("fill", "#00FFFF"); 

				const textPathEl = document.createElementNS(svgNS, "textPath");
				textPathEl.setAttribute("href", "#" + textPathId);
				textPathEl.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", "#" + textPathId);
				textPathEl.setAttribute("startOffset", "0%");

				const word = "Səid Məmmədrzayev_"; // İstədiyin sözü yaz
				const circumference = 2 * Math.PI * textRadius;
				
				// 🔽 BURADA .19 RƏQƏMİNİ .32 İLƏ DƏYİŞ (MÜHÜM)
				const approxCharWidth = textRadius * .25 * .62; 
				
				// 🔽 BURADA SÖZ SAYINI AZALTMAQ ÜÇÜN * 0.6 əlavə et
				let repeatCount = Math.max(1, Math.ceil(circumference / (word.length * approxCharWidth)));
				repeatCount = Math.max(1, Math.floor(repeatCount * 0.04)); // 0.6 azaldar, 0.7 az, 0.5 çox azaldar
				
				textPathEl.textContent = word.repeat(repeatCount);
				textEl.appendChild(textPathEl);
				group.appendChild(textEl);
			}
        }

        if (dIdx === 0) {
            const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
            gsap.set(circle, {
                attr: {
                    cx: gear.center.x,
                    cy: gear.center.y,
                    r: 5,
                    fill: "#000000"
                }
            })
            gearsContainer.appendChild(circle);
            gsap.set(path, {
                attr: {
                    fill: "#000000",
                    "fill-opacity": .25
                }
            })

        } else if (dIdx === (data.length - 1)) {
            gsap.set(path, {
                attr: {
                    fill: "#000000",
                    "fill-opacity": .25
                }
            })
            const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
            gsap.set(circle, {
                attr: {
                    cx: gear.center.x + handleRadius,
                    cy: gear.center.y,
                    r: 5,
                    fill: "#000000"
                }
            })
            gear.group.appendChild(circle);
        }

        path.setAttribute("d", pathD);


        const tl = gsap.timeline({
            repeat: -1,
            paused: true,
        })
            .to(group, {
                duration: params.speed * gear.teethNumber,
                rotation: 360 * (gear.idx % 2 ? -1 : 1),
                svgOrigin: gear.center.x + " " + gear.center.y,
                ease: "none",
            });

        if (dIdx === (data.length - 1)) {
            tl.eventCallback("onUpdate", () => {
                const angle = tl.progress() * 2 * Math.PI;
                const deltaY = Math.sin(angle) * handleRadius;
                gsap.set(pushingHand, {
                    y: deltaY,
                })
                if (deltaY > 8) {
                    const d = Math.max(0, deltaY - 8);
                    gsap.set(sprayerHead, {
                        y: d
                    })

                    let sprayProgress = Math.max(0, tl.progress() - .1);
                    sprayProgress *= (1 / .2);

                    let bubblesOpacity = (sprayProgress > 1) ? 0 : sprayProgress;
                    bubblesOpacity *= (1 - Math.pow(bubblesOpacity, 8));

                    const textProgress = Math.pow(sprayProgress / 1.5, 6);

                    if (!state.sumbitBtnOnPlace) {
                        state.sumbitBtnTextOpacity = (sprayRepeatCounter - 1) * .3 + .3 * textProgress;
                        state.sumbitBtnTextOpacity = Math.pow(state.sumbitBtnTextOpacity, 2);
                    }

                    gsap.set(submitBtn, {
                        color: "rgba(255, 255, 255, " + state.sumbitBtnTextOpacity + ")"
                    })
                    gsap.set(sprayLines, {
                        attr: {
                            "stroke-dashoffset": 70 * sprayProgress
                        },
                        opacity: Math.pow(bubblesOpacity, 2)
                    })
                    sprayBubbles.forEach((b, bIdx) => {
                        gsap.set(b, {
                            x: 25 * (1 - sprayProgress) * (1 + .1 * bIdx),
                            scale: .5 + 1.4 * Math.pow(sprayProgress, 2),
                            transformOrigin: "center center",
                            opacity: bubblesOpacity
                        })
                    })
                }

                gsap.set(gearConnector, {
                    attr: {
                        x1: gear.center.x + handleRadius * Math.cos(angle),
                        y1: gear.center.y + handleRadius * Math.sin(angle),
                        x2: 700 + 18,
                        y2: 646 - 100 + deltaY
                    }
                })
            });

            tl.eventCallback("onRepeat", () => {
                if (!state.sumbitBtnOnPlace) {
                    sprayRepeatCounter++;
                }
            });
        }

        tl.progress(0.6)
        tls.push(tl);
        gears.push(gear);
    })

    return tls;
}


function createPullingTimeline(isFixed, BtnPulled) {
    let tl = gsap.timeline({
        // paused: true,
        defaults: {
            ease: "power1.inOut",
            duration: 1
        },
        onUpdate: animatePullingLine
    });

    if (isFixed && BtnPulled) {
        tl
            .to(state, {
                pullProgress: 1
            }, 0)
            .to(submitBtn, {
                rotation: 0
            }, 0)
            .to(state, {
                duration: .1,
                sumbitBtnOnPlace: 1
            }, .9)
            .to(checkboxPullLine, {
                attr: {y2: 44 - 130}
            }, 0)
            .to(checkboxPullCircle, {
                y: 44 - 130
            }, 0)
    } else if (!isFixed && BtnPulled) {
        tl
            .to(state, {
                pullProgress: 1
            }, 0)
            .to(checkboxPullLine, {
                attr: {y2: 44 - 130}
            }, 0)
            .to(checkboxPullCircle, {
                y: 44 - 130
            }, 0)
    } else if (isFixed && !BtnPulled) {
        tl
            .to(state, {
                pullProgress: 0
            }, 0)
            .to(submitBtn, {
                rotation: -90
            }, 0)
            .to(state, {
                duration: .1,
                sumbitBtnOnPlace: 0
            }, 0)
            .to(checkboxPullLine, {
                attr: {y2: 44}
            }, 0)
            .to(checkboxPullCircle, {
                y: 44
            }, 0)
    } else if (!isFixed && !BtnPulled) {
        tl
            .to(state, {
                pullProgress: 0
            }, 0)
            .to(checkboxPullLine, {
                attr: {y2: 44}
            }, 0)
            .to(checkboxPullCircle, {
                y: 44
            }, 0)
    }


    function animatePullingLine() {
        const buttonOriginPoint = [260, -76];
        const btnWidth = 270;

        const deg = (gsap.getProperty(submitBtn, "rotation") - 4) * Math.PI / 180;

        const btnEnd = [
            buttonOriginPoint[0] - (btnWidth - 20) * Math.cos(deg),
            buttonOriginPoint[1] - (btnWidth - 20) * Math.sin(deg),
        ]
        gsap.set(btnHandlerCircle, {
            attr: {
                cx: btnEnd[0],
                cy: btnEnd[1]
            }
        })

        const handle = 7;
        const r = 10;

        let btnPullLinePath = "M" + (-r - handle) + "," + (250 - (isFixed ? 0 : state.pullProgress * 300));
        btnPullLinePath += "h" + (2 * handle);
        btnPullLinePath += "h" + (-handle);
        btnPullLinePath += " V" + (44 - state.pullProgress * 130);
        const slideAngle = .3 * Math.PI * (1 - (isFixed ? 1 : .5) * state.pullProgress);
        const dx = r * Math.cos(slideAngle);
        const dy = -r * Math.sin(slideAngle);
        btnPullLinePath += "a" + r + ', ' + r + " 0 0 1 " + (r + dx) + " " + dy;
        btnPullLinePath += " L" + btnEnd[0] + "," + btnEnd[1];

        gsap.set(btnPullLine, {
            attr: {
                d: btnPullLinePath
            },
            strokeWidth: 3
        })
    }

    return tl;
}

/* ==================================================================
   YENİ FUNKSİYA: "Səid_Məmmədrzayev" — yazılıb silinən (typewriter)
   imza. Rəngi var(--ink) ilə idarə olunur, ona görə tema dəyişəndə
   avtomatik ağ/qara arasında keçir.
   ================================================================== */
(function initSignatureTypewriter() {
    const el = document.getElementById('signature-text');
    if (!el) return;

    const fullName = "Səid_Məmmədrzayev";
    const typeState = {chars: 0};

    function render() {
        el.textContent = fullName.slice(0, Math.round(typeState.chars));
    }

    const tl = gsap.timeline({repeat: -1});
    tl.to(typeState, {
        chars: fullName.length,
        duration: fullName.length * .11,
        ease: "none",
        onUpdate: render
    })
        .to({}, {duration: 1.3})
        .to(typeState, {
            chars: 0,
            duration: fullName.length * .06,
            ease: "none",
            onUpdate: render
        })
        .to({}, {duration: .6});
})();

/* ==================================================================
   YENİ FUNKSİYA: AZ / EN dil düyməsi — animasiyalı sürüşən indikator
   ================================================================== */
(function initLangToggle() {
    const btn = document.getElementById('lang-toggle');
    if (!btn) return;

    const dict = {
        step_name: {az: "Ad", en: "Name"},
        step_email: {az: "E-mail", en: "Email"},
        step_agree: {az: "Şərt", en: "Terms"},
        agree_label: {az: "şərtlərlə razıyam", en: "agree to whatever"},
        success_text: {az: "Təbriklər! Form uğurla göndərildi", en: "Congrats! Form submitted successfully"},
        reset_btn: {az: "Yenidən başla", en: "Start again"}
    };
    const placeholderDict = {
        ph_name: {az: "ad", en: "name"},
        ph_email: {az: "e-poçt", en: "e-mail"}
    };
    const valueDict = {
        submit_btn: {az: "GÖNDƏR (●'◡'●)", en: "SUMBIT (●'◡'●) "}
    };

    let lang = "az";

    function applyLang() {
        btn.setAttribute('data-active', lang);

        document.querySelectorAll('[data-i18n]').forEach(node => {
            const key = node.getAttribute('data-i18n');
            if (dict[key]) node.textContent = dict[key][lang];
        });
        document.querySelectorAll('[data-i18n-placeholder]').forEach(node => {
            const key = node.getAttribute('data-i18n-placeholder');
            if (placeholderDict[key]) node.placeholder = placeholderDict[key][lang];
        });
        document.querySelectorAll('[data-i18n-value]').forEach(node => {
            const key = node.getAttribute('data-i18n-value');
            if (valueDict[key]) node.value = valueDict[key][lang];
        });
    }

    applyLang();

    btn.addEventListener('click', () => {
        lang = (lang === "az") ? "en" : "az";

        // balaca "flip" animasiyası — mətnlər əvvəl qısaca solur, sonra yenilənir
        const textNodes = document.querySelectorAll('[data-i18n], [data-i18n-placeholder]');
        gsap.timeline()
            .to(textNodes, {
                opacity: .35,
                duration: .12,
                onComplete: applyLang
            })
            .to(textNodes, {
                opacity: 1,
                duration: .18
            });
    })
})();

/* ==================================================================
   YENİ FUNKSİYA: input sahələrini bir kliklə təmizləmək (✕ düyməsi)
   ================================================================== */
(function initInputClearButtons() {
    const clearButtons = Array.from(document.querySelectorAll('.input-clear'));

    clearButtons.forEach(btn => {
        const targetName = btn.getAttribute('data-target');
        const input = document.querySelector('input[name="' + targetName + '"]');
        if (!input) return;

        function refreshVisibility() {
            btn.classList.toggle('visible', input.value.length > 0);
        }

        refreshVisibility();
        input.addEventListener('input', refreshVisibility);

        btn.addEventListener('click', () => {
            input.value = "";
            input.dispatchEvent(new Event('input', {bubbles: true}));
            input.focus();
            gsap.fromTo(btn, {rotate: 0}, {rotate: 180, duration: .3, ease: "power2.out"});
        })
    })
})();

/* ==================================================================
   YENİ FUNKSİYA: səhifə açılanda zərif "giriş" animasiyası
   ================================================================== */
(function initEntranceAnimation() {
    const tl = gsap.timeline({defaults: {ease: "power3.out"}});

    tl.from(".signature-text, .signature-cursor", {
        opacity: 0,
        y: -14,
        duration: .55
    })
        .from(".theme-toggle-wrap", {
            opacity: 0,
            scale: .6,
            duration: .5
        }, "-=.35")
        .from(".lang-toggle-wrap", {
            opacity: 0,
            scale: .6,
            duration: .5
        }, "-=.4")
        .from(".form-container", {
            opacity: 0,
            y: 18,
            duration: .6
        }, "-=.35")
        .from(".scene-svg", {
            opacity: 0,
            duration: .8
        }, "-=.5");
})();

/* Additive mechanical overlay. It observes the existing validation state and
   never replaces the original form, gear, pull, hand, theme or language code. */
const mechanicalMachine = (() => {
    const svg = document.querySelector('.scene-svg');
    const ns = 'http://www.w3.org/2000/svg';
    const make = (tag, attrs = {}) => {
        const el = document.createElementNS(ns, tag);
        Object.keys(attrs).forEach(key => el.setAttribute(key, attrs[key]));
        return el;
    };
    const layer = make('g', {class: 'mechanical-upgrades'});
    const core = make('g', {class: 'power-core-unit', transform: 'translate(400 270)'});
    core.appendChild(make('rect', {x: 0, y: 0, width: 160, height: 63, rx: 5, class: 'machine-case'}));
    [[10, 10], [150, 10], [10, 53], [150, 53]].forEach(p => core.appendChild(make('circle', {cx: p[0], cy: p[1], r: 2.2, class: 'machine-bolt'})));
    const title = make('text', {x: 12, y: 20, class: 'machine-label'}); title.textContent = 'POWER CORE';
    const track = make('rect', {x: 12, y: 28, width: 100, height: 13, rx: 1, class: 'core-track'});
    const fill = make('rect', {x: 14, y: 30, width: 6, height: 9, class: 'core-fill'});
    const pilot = make('circle', {cx: 140, cy: 14, r: 3.2, class: 'core-pilot'});
    const amount = make('text', {x: 120, y: 40, class: 'core-value'}); amount.textContent = '06%';
    const label = make('text', {x: 12, y: 57, class: 'core-status'}); label.textContent = 'IDLE';
    core.append(title, track, fill, pilot, amount, label);

    // These endpoints are fixed to the core output and the large gear's left tangent.
    const rope = make('path', {d: 'M560 302 C588 296 620 310 646 337', class: 'tension-rope'});
    const leverMount = make('g', {transform: 'translate(646 445)'});
    const lever = make('g');
    lever.append(make('line', {x1: 0, y1: 0, x2: 68, y2: -5, class: 'lever-arm'}), make('circle', {cx: 0, cy: 0, r: 7, class: 'lever-pivot'}), make('circle', {cx: 68, cy: -5, r: 4, class: 'lever-end'}));
    leverMount.appendChild(lever);

    // The mount owns the scene position; the inner lock can shake without
    // ever replacing that translate transform and jumping to the left edge.
    const lockMount = make('g', {transform: 'translate(750 440)'});
    const lock = make('g', {class: 'lock-unit'});
    const body = make('rect', {x: 0, y: 20, width: 72, height: 48, rx: 5, class: 'lock-body'});
    const shackle = make('path', {d: 'M16 20 V11 A20 20 0 0 1 56 11 V20', class: 'lock-shackle'});
    const cylinder = make('circle', {cx: 36, cy: 43, r: 9, class: 'lock-cylinder'});
    const keyway = make('path', {d: 'M36 39 a3 3 0 1 0 0.1 0 M36 43 v11', class: 'lock-keyway'});
    const bolt = make('rect', {x: 67, y: 37, width: 24, height: 13, rx: 2, class: 'lock-bolt'});
    const latch = make('line', {x1: 36, y1: 43, x2: 36, y2: 56, class: 'lock-latch'});
    lock.append(body, shackle, cylinder, keyway, bolt, latch);
    lockMount.appendChild(lock);

    const rails = [[567, 316, 646, 337], [714, 446, 750, 474], [750, 474, 704, 550]];
    layer.append(core, rope, leverMount, lockMount);
    svg.appendChild(layer);
    gsap.to(pilot, {attr: {r: 4}, opacity: .45, duration: 1.1, repeat: -1, yoyo: true, ease: 'sine.inOut'});
    return {layer, core, fill, pilot, amount, label, rope, lever, lock, shackle, cylinder, bolt, latch, rails, power: 6, stage: 'idle', ready: false, submitting: false};
})();

function getPowerColor(power) {
    const stops = [[0, [239, 68, 68]], [25, [250, 204, 21]], [50, [249, 115, 22]], [70, [56, 189, 248]], [100, [34, 197, 94]]];
    const upperIndex = stops.findIndex(stop => power <= stop[0]);
    const upper = stops[Math.max(upperIndex, 0)];
    const lower = stops[Math.max(0, upperIndex - 1)];
    const t = upper[0] === lower[0] ? 0 : (power - lower[0]) / (upper[0] - lower[0]);
    const rgb = lower[1].map((channel, i) => Math.round(channel + (upper[1][i] - channel) * t));
    return `rgb(${rgb.join(',')})`;
}

function setMechanicalPower(target, status) {
    gsap.killTweensOf(mechanicalMachine);
    gsap.to(mechanicalMachine, {power: target, duration: .6, ease: 'power2.inOut', onUpdate: () => {
        const p = Math.round(mechanicalMachine.power);
        mechanicalMachine.fill.setAttribute('width', Math.max(6, p * .96));
        mechanicalMachine.amount.textContent = String(p).padStart(2, '0') + '%';
        const color = getPowerColor(p);
        mechanicalMachine.fill.style.fill = color;
        mechanicalMachine.pilot.style.fill = color;
        mechanicalMachine.core.firstChild.style.stroke = color;
    }});
    mechanicalMachine.label.textContent = status;
    gsap.fromTo(mechanicalMachine.pilot, {opacity: .35}, {opacity: 1, duration: .08, repeat: 2, yoyo: true});
}

function sendMechanicalSignal(count) {
    const route = mechanicalMachine.rails.slice(0, Math.min(count, mechanicalMachine.rails.length));
    route.forEach((rail, index) => {
        const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        dot.setAttribute('r', '1.7'); dot.setAttribute('class', 'signal-pulse');
        dot.style.fill = mechanicalMachine.fill.style.fill || '#ef4444';
        mechanicalMachine.layer.appendChild(dot);
        const point = {x: rail[0], y: rail[1]};
        gsap.timeline({delay: index * .14}).set(dot, {attr: {cx: point.x, cy: point.y}, opacity: 0})
            .to(dot, {opacity: .9, duration: .04})
            .to(point, {x: rail[2], y: rail[3], duration: .28, ease: 'power2.inOut', onUpdate: () => gsap.set(dot, {attr: {cx: point.x, cy: point.y}})})
            .to(dot, {opacity: 0, duration: .08, onComplete: () => dot.remove()});
    });
}

function setMechanicalLoad(level) {
    const curve = `M560 302 C${588 + level * 5} ${296 - level * 9} ${620 + level * 5} ${310 - level * 8} 646 337`;
    gsap.to(mechanicalMachine.rope, {attr: {d: curve}, duration: .5, ease: 'power2.inOut'});
    gsap.to(mechanicalMachine.lever, {rotation: -6 + level * 18, duration: .58, ease: 'back.out(1.2)', svgOrigin: '0 0'});
}

function unlockMechanicalLock() {
    mechanicalMachine.ready = false;
    gsap.timeline({onComplete: () => mechanicalMachine.ready = true})
        .to(mechanicalMachine.cylinder, {rotation: 90, duration: .25, svgOrigin: '786 483', ease: 'power2.inOut'})
        .to(mechanicalMachine.bolt, {x: 17, duration: .25, ease: 'power3.out'}, '-=.08')
        .to(mechanicalMachine.shackle, {y: -8, duration: .28, ease: 'back.out(1.2)'}, '-=.1')
        .to(mechanicalMachine.latch, {attr: {y2: 24}, duration: .16});
}

function updateMechanicalMachine() {
    const stage = checkboxEl.checked && nameValid && emailValid ? 'ready' : emailValid ? 'email' : nameValid ? 'name' : 'idle';
    if (stage === mechanicalMachine.stage || mechanicalMachine.submitting) return;
    mechanicalMachine.stage = stage;
    const config = {idle: [6, 'IDLE', 0], name: [30, 'INPUT', .3], email: [70, 'CHARGING', .65], ready: [100, 'READY', 1]}[stage];
    setMechanicalPower(config[0], config[1]); setMechanicalLoad(config[2]);
    if (stage === 'name') sendMechanicalSignal(1);
    if (stage === 'email') {
        sendMechanicalSignal(2);
        gsap.to(mechanicalMachine.cylinder, {rotation: 18, duration: .2, svgOrigin: '786 483'});
    }
    if (stage === 'ready') { sendMechanicalSignal(4); unlockMechanicalLock(); }
    if (stage !== 'ready') {
        mechanicalMachine.ready = false;
        gsap.to([mechanicalMachine.bolt, mechanicalMachine.shackle], {x: 0, y: 0, duration: .2});
        gsap.to(mechanicalMachine.latch, {attr: {y2: 43}, duration: .15});
    }
}

function runMechanicalSubmit() {
    mechanicalMachine.submitting = true;
    gsap.timeline()
        .to(gearsTls, {timeScale: 1.65, duration: .3, ease: 'power2.inOut'})
        .add(() => sendMechanicalSignal(3), 0)
        .to(mechanicalMachine.lever, {rotation: 19, duration: .35, ease: 'power3.out', svgOrigin: '0 0'}, .15)
        .to(grabbingHand, {x: '+=24', y: '-=12', duration: .4, ease: 'power2.inOut'}, .3)
        .to(submitBtn, {y: 5, scaleY: .96, duration: .12, ease: 'power2.in'})
        .to(submitBtn, {y: 0, scaleY: 1, duration: .18, ease: 'back.out(1.4)'})
        .to(sprayerHead, {y: 10, duration: .12, ease: 'power2.in'}, '-=.08')
        .to(sprayLines, {opacity: .7, duration: .08}, '<')
        .to(sprayerHead, {y: 0, duration: .2, ease: 'power2.out'})
        .to(sprayLines, {opacity: 0, duration: .15}, '<')
        .to(gearsTls, {timeScale: 0, duration: .4, ease: 'power3.out'})
        .add(() => gearsTls.forEach(t => t.pause()), '+=.04')
        .to({}, {duration: .22})
        .to('svg > *', {opacity: 0, duration: .12, stagger: .015})
        .to('.form-row', {opacity: 0, duration: .12, stagger: .04}, '<')
        .add(() => { showSuccessMessage(); spawnConfetti(); });
}

nameEl.addEventListener('input', updateMechanicalMachine);
emailEl.addEventListener('input', updateMechanicalMachine);
checkboxEl.addEventListener('change', updateMechanicalMachine);
submitBtn.addEventListener('click', event => {
    const ready = nameValid && emailValid && checkboxEl.checked && sprayRepeatCounter > 1 && mechanicalMachine.ready && !mechanicalMachine.submitting;
    if (!ready) return;
    event.stopImmediatePropagation();
    runMechanicalSubmit();
}, true);
submitBtn.addEventListener('click', () => {
    if (!mechanicalMachine.ready && !mechanicalMachine.submitting) gsap.fromTo(mechanicalMachine.lock, {x: -3}, {x: 0, duration: .07, repeat: 3, yoyo: true});
});

// Focus/clear feedback for the existing form controls. These tweens only touch
// the HTML rows and never the SVG pull transform managed by the original code.
[nameEl, emailEl].forEach(input => {
    const row = input.closest('.form-row');
    input.addEventListener('focus', () => {
        gsap.killTweensOf(row);
        gsap.to(row, {x: 2, duration: .16, ease: 'power2.out'});
    });
    input.addEventListener('blur', () => gsap.to(row, {x: 0, duration: .24, ease: 'power2.out'}));
    input.addEventListener('input', () => row.classList.toggle('has-value', Boolean(input.value)));
});

submitBtn.addEventListener('mouseenter', () => {
    if (!mechanicalMachine.submitting) gsap.to(submitBtn, {scale: 1.015, duration: .16, ease: 'power2.out'});
});
submitBtn.addEventListener('mouseleave', () => gsap.to(submitBtn, {scale: 1, duration: .2, ease: 'power2.out'}));

// Hover reactions stay local to each object and deliberately avoid the
// transforms that drive the original gear/pull timelines.
function addMachineHover(selector, enter, leave) {
    document.querySelectorAll(selector).forEach(element => {
        element.addEventListener('mouseenter', () => enter(element));
        element.addEventListener('mouseleave', () => leave(element));
    });
}

addMachineHover('.power-core-unit', element => {
    gsap.to(element.querySelectorAll('.machine-bolt'), {rotation: 90, duration: .25, stagger: .03, transformOrigin: '50% 50%'});
    gsap.to(mechanicalMachine.pilot, {attr: {r: 5}, duration: .18, ease: 'power2.out'});
}, element => {
    gsap.to(element.querySelectorAll('.machine-bolt'), {rotation: 0, duration: .25, stagger: .02, transformOrigin: '50% 50%'});
    gsap.to(mechanicalMachine.pilot, {attr: {r: 3.2}, duration: .2});
});

addMachineHover('.lock-unit', () => {
    gsap.to(mechanicalMachine.cylinder, {rotation: '+=22', duration: .24, transformOrigin: '50% 50%', ease: 'power2.out'});
    gsap.fromTo(mechanicalMachine.bolt, {x: 0}, {x: 4, duration: .12, repeat: 1, yoyo: true});
}, () => {});

addMachineHover('.gears > g', element => {
    gsap.to(element, {opacity: .72, duration: .16});
}, element => gsap.to(element, {opacity: 1, duration: .22}));

addMachineHover('.weight-big-container, .scales-container', element => {
    gsap.to(element, {opacity: .72, duration: .15});
}, element => gsap.to(element, {opacity: 1, duration: .2}));

addMachineHover('.car-container', () => {
    gsap.fromTo(car, {y: 0}, {y: -3, duration: .13, repeat: 1, yoyo: true, ease: 'power1.inOut'});
}, () => {});

addMachineHover('.spray-hand-container', () => {
    gsap.fromTo(sprayerHead, {y: 0}, {y: -3, duration: .14, repeat: 1, yoyo: true, ease: 'power1.inOut'});
}, () => {});
