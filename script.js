(() => {
    document.documentElement.classList.add("js");

    setupCopyChips();

    function setupCopyChips() {
        const chips = document.querySelectorAll(".copy-chip[data-copy]");
        if (!chips.length) {
            return;
        }

        let toast;
        let toastTimer;

        function showToast(message) {
            if (!toast) {
                toast = document.createElement("div");
                toast.className = "copy-toast";
                toast.setAttribute("role", "status");
                toast.setAttribute("aria-live", "polite");
                document.body.appendChild(toast);
            }
            toast.textContent = message;
            toast.classList.remove("is-visible");
            void toast.offsetWidth;
            toast.classList.add("is-visible");
            clearTimeout(toastTimer);
            toastTimer = setTimeout(function () {
                toast.classList.remove("is-visible");
            }, 1800);
        }

        async function copyText(text) {
            try {
                if (navigator.clipboard && window.isSecureContext) {
                    await navigator.clipboard.writeText(text);
                    return true;
                }
            } catch (error) {
                /* fall through to legacy copy */
            }
            try {
                const area = document.createElement("textarea");
                area.value = text;
                area.setAttribute("readonly", "");
                area.style.position = "absolute";
                area.style.left = "-9999px";
                document.body.appendChild(area);
                area.select();
                const copied = document.execCommand("copy");
                document.body.removeChild(area);
                return copied;
            } catch (error) {
                return false;
            }
        }

        chips.forEach(function (chip) {
            chip.addEventListener("click", async function () {
                const value = chip.getAttribute("data-copy") || "";
                const copied = await copyText(value);
                if (copied) {
                    chip.classList.remove("is-copied");
                    void chip.offsetWidth;
                    chip.classList.add("is-copied");
                    setTimeout(function () {
                        chip.classList.remove("is-copied");
                    }, 1200);
                    showToast("✓ Skopírované do schránky");
                } else {
                    showToast("Kopírovanie sa nepodarilo");
                }
            });
        });
    }

    const calendarTitle = document.querySelector("#calendar-title");
    const calendarGrid = document.querySelector("#calendar-grid");
    const calendarSection = document.querySelector(".availability-calendar");
    const calendarHeader = document.querySelector(".calendar-header");
    const calendarMonths = document.querySelector("#calendar-months");
    const calendarMore = document.querySelector("#calendar-more");
    const calendarMoreMonths = document.querySelector("#calendar-more-months");
    const selectionStatus = document.querySelector("#calendar-selection-status");
    const bookingPanel = document.querySelector("#booking-panel");
    const bookingFrom = document.querySelector("#booking-from");
    const bookingTo = document.querySelector("#booking-to");
    const bookingGuests = document.querySelector("#booking-guests");
    const bookingPayment = document.querySelector("#booking-payment");
    const bookingPriceList = document.querySelector("#booking-price-list");
    const bookingNights = document.querySelector("#booking-nights");
    const bookingTotal = document.querySelector("#booking-total");
    const bookingTotalOriginal = document.querySelector("#booking-total-original");
    const bookingNote = document.querySelector("#booking-note");
    const bookingSubmit = document.querySelector("#booking-submit");
    const bookingClear = document.querySelector("#booking-clear");
    const reservationSection = document.querySelector("#reservation-form-section");
    const reservationForm = document.querySelector("#reservation-form");
    const reservationSummaryDates = document.querySelector("#reservation-summary-dates");
    const reservationSummaryGuests = document.querySelector("#reservation-summary-guests");
    const reservationSummaryPayment = document.querySelector("#reservation-summary-payment");
    const reservationSummaryPrice = document.querySelector("#reservation-summary-price");
    const reservationError = document.querySelector("#reservation-form-error");
    const reservationStatus = document.querySelector("#reservation-form-status");
    const reservationRequiredConsent = document.querySelector("#reservation-consent-required");
    const reservationMarketingConsent = document.querySelector("#reservation-consent-marketing");
    const reservationFirstName = document.querySelector("#reservation-first-name");
    const reservationLastName = document.querySelector("#reservation-last-name");
    const reservationEmail = document.querySelector("#reservation-email");
    const reservationPhone = document.querySelector("#reservation-phone");
    const reservationBirthDate = document.querySelector("#reservation-birth-date");
    const reservationIdentityDocument = document.querySelector("#reservation-identity-document");
    const reservationStreet = document.querySelector("#reservation-street");
    const reservationCity = document.querySelector("#reservation-city");
    const reservationZip = document.querySelector("#reservation-zip");
    const reservationCountry = document.querySelector("#reservation-country");
    const reservationNotes = document.querySelector("#reservation-notes");
    const reservationFinalSubmit = document.querySelector("#reservation-final-submit");
    const mobileBookingHint = document.querySelector("#mobile-booking-hint");
    const mobileBookingHintDismiss = document.querySelector("#mobile-booking-hint-dismiss");
    const bookingConfig = window.BOOKING_CONFIG || {};
    const calendarTodayButton = calendarSection?.querySelector('[data-action="today"]');
    const calendarNearestButton = calendarSection?.querySelector('[data-action="nearest"]');
    const calendarPrevButton = calendarSection?.querySelector('[data-action="prev"]');
    const calendarNextButton = calendarSection?.querySelector('[data-action="next"]');

    if (!calendarTitle || !calendarGrid || !calendarSection) {
        return;
    }

    const weekdayLabels = ["Po", "Ut", "St", "\u0160t", "Pi", "So", "Ne"];
    const monthNames = [
        "Janu\u00E1r",
        "Febru\u00E1r",
        "Marec",
        "Apr\u00EDl",
        "M\u00E1j",
        "J\u00FAn",
        "J\u00FAl",
        "August",
        "September",
        "Okt\u00F3ber",
        "November",
        "December",
    ];

    const calendarId = "8710a06546b2ee7d08b9b6faf00286be9036681f8092ec64150650c81adea127@group.calendar.google.com";
    const apiKey = "AIzaSyDo6fFMvGhf9QDMzlkPV6bKBPNYDHy6fUs";
    const refreshIntervalMs = 10 * 60 * 1000;
    const baseNightRate = Number(calendarSection.dataset.baseRate || 150);
    const singleNightRate = Number(calendarSection.dataset.singleNightRate || 195);
    const reservationApiUrl = String(bookingConfig.endpoint || "").trim();
    const reservationOwnerEmail = String(bookingConfig.ownerEmail || "").trim();
    const approvalCalendarId = String(bookingConfig.approvalCalendarId || calendarId).trim();
    const visibleMonthCount = 2;
    // Rezervovať sa dá na 12 mesiacov dopredu; obsadenosť sa načítava pre celé toto obdobie.
    const bookableMonthCount = 12;
    const lastMonthIndex = bookableMonthCount - visibleMonthCount;
    let bookedDates = new Set();
    let bookingsLoaded = false;
    let suggestedDates = new Set();
    let suggestionNotice = "";
    let selectedStart = null;
    let selectedEnd = null;
    let isSubmittingReservation = false;
    let pointerSelectionActive = false;
    let pointerAnchorDate = null;
    let pointerCurrentDate = null;
    let pointerUsesExistingStart = false;
    let pointerSelectionStartBeforeDrag = null;
    let pointerSelectionEndBeforeDrag = null;
    let activePointerId = null;
    let suppressCalendarClick = false;
    let mobileBookingHintVisible = false;
    let mobileBookingHintShownThisSelection = false;
    let mobileBookingHintHideTimeout = null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let currentMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const formatDateKey = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    };

    const parseDateKey = (dateKey) => {
        const [year, month, day] = dateKey.split("-").map(Number);
        return new Date(year, month - 1, day);
    };

    const compareDates = (left, right) => left.getTime() - right.getTime();

    const formatDisplayDate = (date) =>
        `${String(date.getDate()).padStart(2, "0")}.${String(date.getMonth() + 1).padStart(2, "0")}.${date.getFullYear()}`;

    const formatPrice = (value) =>
        new Intl.NumberFormat("sk-SK", {
            style: "currency",
            currency: "EUR",
            maximumFractionDigits: 0,
        }).format(value);

    // Jemné animácie rezervácie; pri vypnutých animáciách v systéme sa nepoužijú.
    const motionAllowed = () =>
        !(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) && typeof Element.prototype.animate === "function";
    const easeOut = "cubic-bezier(0.22, 1, 0.36, 1)";
    let pendingMonthAnimation = 0;
    let lastShownTotal = null;
    let lastPriceListKey = "";
    let totalAnimationFrame = 0;

    const animateTotal = (element, target) => {
        window.cancelAnimationFrame(totalAnimationFrame);
        const from = lastShownTotal;
        lastShownTotal = target;
        if (!motionAllowed() || from === null || from === target) {
            element.textContent = formatPrice(target);
            return;
        }
        const startTime = performance.now();
        const duration = 550;
        const step = (now) => {
            const progress = Math.min(1, (now - startTime) / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            element.textContent = formatPrice(Math.round(from + (target - from) * eased));
            if (progress < 1) {
                totalAnimationFrame = window.requestAnimationFrame(step);
            }
        };
        totalAnimationFrame = window.requestAnimationFrame(step);
        element.animate(
            [{ transform: "scale(1)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }],
            { duration: 550, easing: easeOut }
        );
    };

    const usesTouchCalendarSelection = () =>
        window.matchMedia?.("(hover: none), (pointer: coarse)")?.matches || false;

    const setReservationStatus = (state, message) => {
        if (!reservationStatus) {
            return;
        }

        if (!message) {
            reservationStatus.hidden = true;
            reservationStatus.textContent = "";
            reservationStatus.removeAttribute("data-state");
            return;
        }

        reservationStatus.hidden = false;
        reservationStatus.textContent = message;
        reservationStatus.dataset.state = state;
    };

    const setReservationSubmittingState = (submitting) => {
        isSubmittingReservation = submitting;
        if (!reservationFinalSubmit) {
            return;
        }

        reservationFinalSubmit.disabled = submitting;
        reservationFinalSubmit.textContent = submitting ? "Odosielam rezerváciu..." : "Rezervujte teraz";
    };

    const getInclusiveRange = (start, end) => {
        if (!start || !end) {
            return [];
        }

        const dates = [];
        const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
        const rangeEnd = new Date(end.getFullYear(), end.getMonth(), end.getDate());

        while (cursor <= rangeEnd) {
            dates.push(new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()));
            cursor.setDate(cursor.getDate() + 1);
        }

        return dates;
    };

    const getStayNights = (start, end) => {
        if (!start || !end || compareDates(end, start) <= 0) {
            return [];
        }

        const nights = [];
        const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
        while (cursor < end) {
            nights.push(new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()));
            cursor.setDate(cursor.getDate() + 1);
        }
        return nights;
    };

    const isDateSelectable = (date) => date >= today && !bookedDates.has(formatDateKey(date));

    const isRangeSelectable = (start, end) => {
        if (!start || !end || compareDates(end, start) < 0) {
            return false;
        }
        return getInclusiveRange(start, end).every(isDateSelectable);
    };

    const getNightRate = (nightCount) => nightCount === 1 ? singleNightRate : baseNightRate;

    const getDiscountRate = (nightCount) => {
        if (nightCount >= 5) {
            return 0.15;
        }
        if (nightCount === 4) {
            return 0.1;
        }
        if (nightCount === 3) {
            return 0.05;
        }
        return 0;
    };

    const hasPricing = () => baseNightRate > 0 && singleNightRate > 0;

    const hideReservationForm = () => {
        if (!reservationSection) {
            return;
        }
        reservationSection.hidden = true;
        if (reservationError) {
            reservationError.hidden = true;
        }
        setReservationStatus("", "");
    };

    const isMobileBookingHintEligible = () =>
        window.matchMedia("(max-width: 960px)").matches;

    const hideMobileBookingHint = () => {
        if (!mobileBookingHint) {
            return;
        }
        if (mobileBookingHintHideTimeout) {
            window.clearTimeout(mobileBookingHintHideTimeout);
            mobileBookingHintHideTimeout = null;
        }
        mobileBookingHint.classList.remove("is-visible");
        mobileBookingHint.classList.add("is-hiding");
        mobileBookingHintVisible = false;
        mobileBookingHintHideTimeout = window.setTimeout(() => {
            mobileBookingHint.hidden = true;
            mobileBookingHint.setAttribute("aria-hidden", "true");
            mobileBookingHint.classList.remove("is-hiding");
            mobileBookingHintHideTimeout = null;
        }, 220);
    };

    const scrollToBookingPanel = () => {
        if (!bookingPanel || bookingPanel.hidden) {
            return;
        }
        bookingPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const showMobileBookingHint = () => {
        if (!mobileBookingHint || !bookingPanel || bookingPanel.hidden) {
            return;
        }
        if (mobileBookingHintHideTimeout) {
            window.clearTimeout(mobileBookingHintHideTimeout);
            mobileBookingHintHideTimeout = null;
        }
        mobileBookingHint.hidden = false;
        mobileBookingHint.setAttribute("aria-hidden", "false");
        mobileBookingHint.classList.remove("is-hiding");
        requestAnimationFrame(() => {
            mobileBookingHint.classList.add("is-visible");
        });
        mobileBookingHintVisible = true;
        mobileBookingHintShownThisSelection = true;
    };

    const maybeShowMobileBookingHint = () => {
        if (!bookingPanel || bookingPanel.hidden) {
            hideMobileBookingHint();
            return;
        }

        if (!isMobileBookingHintEligible() || mobileBookingHintShownThisSelection) {
            return;
        }

        showMobileBookingHint();
    };

    const getFinalPrice = (nights) => {
        const nightRate = getNightRate(nights.length);
        const originalTotal = nights.reduce((sum) => sum + nightRate, 0);
        const discountRate = getDiscountRate(nights.length);
        return {
            originalTotal,
            discountRate,
            discountAmount: Math.round(originalTotal * discountRate),
            finalTotal: originalTotal - Math.round(originalTotal * discountRate),
        };
    };

    const resetSelection = () => {
        selectedStart = null;
        selectedEnd = null;
        mobileBookingHintShownThisSelection = false;
        hideMobileBookingHint();
        hideReservationForm();
    };

    const getResolvedSelection = (anchorDate, targetDate, keepExistingStart) => {
        if (!anchorDate || !targetDate) {
            return { start: null, end: null };
        }

        if (keepExistingStart) {
            if (compareDates(targetDate, anchorDate) <= 0) {
                return { start: targetDate, end: null };
            }

            if (!isRangeSelectable(anchorDate, targetDate)) {
                return { start: targetDate, end: null };
            }

            return { start: anchorDate, end: targetDate };
        }

        if (compareDates(targetDate, anchorDate) === 0) {
            return { start: anchorDate, end: null };
        }

        const start = compareDates(targetDate, anchorDate) < 0 ? targetDate : anchorDate;
        const end = compareDates(targetDate, anchorDate) < 0 ? anchorDate : targetDate;

        if (!isRangeSelectable(start, end)) {
            return { start: targetDate, end: null };
        }

        return { start, end };
    };

    const getDisplayedSelection = () => {
        if (!pointerSelectionActive || !pointerAnchorDate || !pointerCurrentDate) {
            return { start: selectedStart, end: selectedEnd };
        }

        return getResolvedSelection(pointerAnchorDate, pointerCurrentDate, pointerUsesExistingStart);
    };

    const updateSelectionStatus = () => {
        if (!selectionStatus) {
            return;
        }

        if (suggestionNotice) {
            selectionStatus.textContent = suggestionNotice;
            return;
        }

        const { start, end } = getDisplayedSelection();

        if (start && end) {
            selectionStatus.textContent = `Vybraný pobyt: od ${formatDisplayDate(start)} do ${formatDisplayDate(end)}.`;
            return;
        }

        if (start) {
            selectionStatus.textContent = usesTouchCalendarSelection()
                ? `Začiatok pobytu: ${formatDisplayDate(start)}. Kliknite na deň odchodu.`
                : `Začiatok pobytu: ${formatDisplayDate(start)}. Kliknite na deň odchodu alebo k nemu potiahnite.`;
            return;
        }

        selectionStatus.textContent = usesTouchCalendarSelection()
            ? "Kliknite na deň príchodu a potom na deň odchodu."
            : "Kliknite na deň príchodu a potom na deň odchodu, alebo medzi nimi potiahnite myšou.";
    };

    const updateBookingPanel = () => {
        if (
            !bookingPanel ||
            !bookingFrom ||
            !bookingTo ||
            !bookingPriceList ||
            !bookingNights ||
            !bookingTotal ||
            !bookingTotalOriginal ||
            !bookingNote ||
            !bookingSubmit
        ) {
            return;
        }

        const nights = getStayNights(selectedStart, selectedEnd);
        const canShowPanel = Boolean(selectedStart && selectedEnd && nights.length > 0);

        const panelWasHidden = bookingPanel.hidden;
        bookingPanel.hidden = !canShowPanel;
        if (!canShowPanel) {
            lastPriceListKey = "";
            bookingSubmit.disabled = true;
            bookingTotalOriginal.hidden = true;
            mobileBookingHintShownThisSelection = false;
            hideMobileBookingHint();
            hideReservationForm();
            return;
        }

        bookingFrom.textContent = formatDisplayDate(selectedStart);
        bookingTo.textContent = formatDisplayDate(selectedEnd);
        bookingNights.textContent = `${nights.length} ${nights.length === 1 ? "noc" : nights.length <= 4 ? "noci" : "nocí"}`;

        if (hasPricing()) {
            const { originalTotal, discountRate, discountAmount, finalTotal } = getFinalPrice(nights);
            const itemsMarkup = nights
                .map((nightDate) => {
                    const rate = getNightRate(nights.length);
                    return `
                        <div class="booking-price-item">
                            <span>${formatDisplayDate(nightDate)}</span>
                            <strong>${formatPrice(rate)}</strong>
                        </div>
                    `;
                })
                .join("");

            const discountMarkup = discountRate > 0
                ? `
                    <div class="booking-price-summary">
                        <div class="booking-price-item booking-price-item--summary">
                            <span>Medzisúčet</span>
                            <strong>${formatPrice(originalTotal)}</strong>
                        </div>
                        <div class="booking-price-item booking-price-item--discount">
                            <span>Zľava za ${nights.length} ${nights.length === 1 ? "noc" : nights.length <= 4 ? "noci" : "nocí"} (${Math.round(discountRate * 100)}%)</span>
                            <strong>- ${formatPrice(discountAmount)}</strong>
                        </div>
                    </div>
                `
                : "";

            const priceListKey = `${formatDateKey(selectedStart)}|${formatDateKey(selectedEnd)}`;
            if (priceListKey !== lastPriceListKey) {
                bookingPriceList.innerHTML = `${itemsMarkup}${discountMarkup}`;
                lastPriceListKey = priceListKey;
                if (motionAllowed()) {
                    bookingPriceList.querySelectorAll(".booking-price-item").forEach((item, index) => {
                        item.animate(
                            [
                                { opacity: 0, transform: "translateY(8px)" },
                                { opacity: 1, transform: "translateY(0)" },
                            ],
                            { duration: 360, delay: 80 + Math.min(index, 10) * 45, easing: easeOut, fill: "backwards" }
                        );
                    });
                }
            }
            animateTotal(bookingTotal, finalTotal);
            bookingTotalOriginal.textContent = formatPrice(originalTotal);
            bookingTotalOriginal.hidden = discountRate <= 0;
        } else {
            bookingPriceList.innerHTML = '<p class="booking-price-placeholder">Cena pobytu bude potvrdená individuálne po odoslaní dopytu.</p>';
            bookingTotal.textContent = "Podľa výberu";
            bookingTotalOriginal.hidden = true;
        }

        const isReady = Boolean(bookingGuests?.value && bookingPayment?.value);
        bookingSubmit.disabled = !isReady;
        const discountRate = getDiscountRate(nights.length);
        bookingNote.textContent = isReady
            ? nights.length === 1
                ? "Pri pobyte na jednu noc je v cene započítaný príplatok 30%."
                : discountRate > 0
                ? `Po odoslaní žiadosti príde majiteľovi email na schválenie. V cene je započítaná zľava ${Math.round(discountRate * 100)}%.`
                : "Pokračujte na formulár rezervácie s vybraným termínom."
            : "Doplňte počet osôb a spôsob platby pre pokračovanie.";

        if (panelWasHidden && motionAllowed()) {
            bookingPanel.animate(
                [
                    { opacity: 0, transform: "translateY(18px) scale(0.98)" },
                    { opacity: 1, transform: "translateY(0) scale(1)" },
                ],
                { duration: 480, easing: easeOut }
            );
        }

        maybeShowMobileBookingHint();
    };

    const updateReservationSummary = () => {
        if (
            !reservationSummaryDates ||
            !reservationSummaryGuests ||
            !reservationSummaryPayment ||
            !reservationSummaryPrice ||
            !selectedStart ||
            !selectedEnd
        ) {
            return;
        }

        const nights = getStayNights(selectedStart, selectedEnd);
        const { discountRate, finalTotal } = getFinalPrice(nights);
        reservationSummaryDates.textContent = `Termín: ${formatDisplayDate(selectedStart)} - ${formatDisplayDate(selectedEnd)}`;
        reservationSummaryGuests.textContent = `Počet osôb: ${bookingGuests?.value || "-"}`;
        reservationSummaryPayment.textContent = `Platba: ${bookingPayment?.value || "-"}`;
        reservationSummaryPrice.textContent = discountRate > 0
            ? `Cena po zľave: ${formatPrice(finalTotal)}`
            : `Cena: ${formatPrice(finalTotal)}`;
    };

    const revealReservationForm = () => {
        if (!reservationSection) {
            return;
        }
        const formWasHidden = reservationSection.hidden;
        reservationSection.hidden = false;
        updateReservationSummary();
        if (formWasHidden && motionAllowed()) {
            reservationSection.querySelectorAll(".pricing-copy, .reservation-form-summary, .reservation-grid > *, .reservation-consents, .reservation-submit").forEach((item, index) => {
                item.animate(
                    [
                        { opacity: 0, transform: "translateY(14px)" },
                        { opacity: 1, transform: "translateY(0)" },
                    ],
                    { duration: 460, delay: 150 + Math.min(index, 12) * 40, easing: easeOut, fill: "backwards" }
                );
            });
        }
        reservationSection.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const getInputValue = (input) => (input?.value || "").trim();

    const formatBirthDateInput = (value) => {
        const digits = String(value || "").replace(/\D/g, "").slice(0, 8);
        if (digits.length <= 2) {
            return digits;
        }
        if (digits.length <= 4) {
            return `${digits.slice(0, 2)}.${digits.slice(2)}`;
        }
        return `${digits.slice(0, 2)}.${digits.slice(2, 4)}.${digits.slice(4)}`;
    };

    const isValidBirthDate = (value) => {
        const match = String(value || "").match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
        if (!match) {
            return false;
        }

        const day = Number(match[1]);
        const month = Number(match[2]);
        const year = Number(match[3]);
        const date = new Date(year, month - 1, day);
        return (
            date.getFullYear() === year &&
            date.getMonth() === month - 1 &&
            date.getDate() === day &&
            date <= today
        );
    };

    const validateBirthDate = () => {
        if (!reservationBirthDate) {
            return;
        }

        const value = getInputValue(reservationBirthDate);
        reservationBirthDate.setCustomValidity(
            value && !isValidBirthDate(value)
                ? "Zadajte platný dátum narodenia vo formáte DD.MM.YYYY."
                : ""
        );
    };

    const buildReservationPayload = () => {
        if (!selectedStart || !selectedEnd) {
            return null;
        }

        const nights = getStayNights(selectedStart, selectedEnd);
        if (nights.length <= 0) {
            return null;
        }

        const { discountRate, finalTotal, originalTotal } = getFinalPrice(nights);

        return {
            ownerEmail: reservationOwnerEmail,
            calendarId: approvalCalendarId,
            startDate: formatDateKey(selectedStart),
            endDate: formatDateKey(selectedEnd),
            startDateLabel: formatDisplayDate(selectedStart),
            endDateLabel: formatDisplayDate(selectedEnd),
            nights: nights.length,
            guestCount: bookingGuests?.value || "",
            paymentMethod: bookingPayment?.value || "",
            originalPrice: originalTotal,
            originalPriceLabel: formatPrice(originalTotal),
            discountRate,
            totalPrice: finalTotal,
            totalPriceLabel: formatPrice(finalTotal),
            guestFirstName: getInputValue(reservationFirstName),
            guestLastName: getInputValue(reservationLastName),
            guestEmail: getInputValue(reservationEmail),
            guestPhone: getInputValue(reservationPhone),
            birthDate: getInputValue(reservationBirthDate),
            identityDocument: getInputValue(reservationIdentityDocument),
            street: getInputValue(reservationStreet),
            city: getInputValue(reservationCity),
            zip: getInputValue(reservationZip),
            country: getInputValue(reservationCountry),
            notes: getInputValue(reservationNotes),
            consents: {
                required: Boolean(reservationRequiredConsent?.checked),
                marketing: Boolean(reservationMarketingConsent?.checked),
            },
        };
    };

    const renderMonthGrid = (monthDate, selectionStart, selectionEnd) => {
        const panel = document.createElement("section");
        panel.className = "calendar-month";

        const title = document.createElement("h3");
        title.className = "calendar-month-title";
        title.textContent = `${monthNames[monthDate.getMonth()]} ${monthDate.getFullYear()}`;
        panel.appendChild(title);

        const monthGrid = document.createElement("div");
        monthGrid.className = "calendar-month-grid";

        weekdayLabels.forEach((label) => {
            const cell = document.createElement("div");
            cell.className = "calendar-day";
            cell.textContent = label;
            monthGrid.appendChild(cell);
        });

        const year = monthDate.getFullYear();
        const month = monthDate.getMonth();
        const firstOfMonth = new Date(year, month, 1);
        const startIndex = (firstOfMonth.getDay() + 6) % 7;
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const prevMonthDays = new Date(year, month, 0).getDate();

        for (let i = 0; i < startIndex; i += 1) {
            const day = prevMonthDays - startIndex + i + 1;
            const cell = document.createElement("div");
            cell.className = "calendar-cell muted";
            cell.textContent = String(day);
            monthGrid.appendChild(cell);
        }

        for (let day = 1; day <= daysInMonth; day += 1) {
            const cellDate = new Date(year, month, day);
            const cell = document.createElement("div");
            const dateKey = formatDateKey(cellDate);
            const isPast = cellDate < today;
            const hasStart = selectionStart && formatDateKey(selectionStart) === dateKey;
            const hasEnd = selectionEnd && formatDateKey(selectionEnd) === dateKey;
            const isInRange =
                selectionStart &&
                selectionEnd &&
                compareDates(cellDate, selectionStart) >= 0 &&
                compareDates(cellDate, selectionEnd) <= 0;

            if (bookedDates.has(dateKey)) {
                cell.className = isPast
                    ? "calendar-cell booked past-booked"
                    : "calendar-cell booked";
            } else if (isPast) {
                cell.className = "calendar-cell unavailable";
            } else {
                cell.className = suggestedDates.has(dateKey)
                    ? "calendar-cell available suggested"
                    : "calendar-cell available";
                cell.dataset.date = dateKey;
                cell.setAttribute("role", "button");
                cell.setAttribute("tabindex", "0");
            }

            if (hasStart && hasEnd) {
                cell.classList.add("selected-single");
            } else if (hasStart) {
                cell.classList.add("selected-start");
            } else if (hasEnd) {
                cell.classList.add("selected-end");
            } else if (isInRange) {
                cell.classList.add("selected-range");
            }

            if (pointerSelectionActive && hasStart && !hasEnd) {
                cell.classList.add("selection-anchor");
            }

            cell.textContent = String(day);
            monthGrid.appendChild(cell);
        }

        const totalCells = weekdayLabels.length + startIndex + daysInMonth;
        const remainingCells = 7 - (totalCells % 7 || 7);

        for (let i = 1; i <= remainingCells; i += 1) {
            const cell = document.createElement("div");
            cell.className = "calendar-cell muted";
            cell.textContent = String(i);
            monthGrid.appendChild(cell);
        }

        panel.appendChild(monthGrid);
        return panel;
    };

    const getBookableMonth = (index) => new Date(today.getFullYear(), today.getMonth() + index, 1);

    const getMonthIndex = (date) =>
        (date.getFullYear() - today.getFullYear()) * 12 + date.getMonth() - today.getMonth();

    const formatMonthPair = (startIndex) => {
        const first = getBookableMonth(startIndex);
        const last = getBookableMonth(Math.min(startIndex + visibleMonthCount, bookableMonthCount) - 1);
        const lastLabel = `${monthNames[last.getMonth()]} ${last.getFullYear()}`;
        if (first.getTime() === last.getTime()) {
            return lastLabel;
        }
        return first.getFullYear() === last.getFullYear()
            ? `${monthNames[first.getMonth()]} – ${lastLabel}`
            : `${monthNames[first.getMonth()]} ${first.getFullYear()} – ${lastLabel}`;
    };

    const buildMonthStrip = () => {
        if (!calendarMonths) {
            return;
        }
        for (let index = 0; index < bookableMonthCount; index += 1) {
            const monthDate = getBookableMonth(index);
            const button = document.createElement("button");
            button.type = "button";
            button.className = "calendar-month-chip";
            button.dataset.monthIndex = String(index);

            const name = document.createElement("span");
            name.textContent = monthNames[monthDate.getMonth()];
            const year = document.createElement("small");
            year.textContent = String(monthDate.getFullYear());
            button.append(name, " ", year);
            calendarMonths.appendChild(button);
        }
    };

    const updateMonthControls = () => {
        const currentIndex = getMonthIndex(currentMonth);
        const nextIndex = currentIndex + visibleMonthCount;
        calendarTitle.textContent = formatMonthPair(currentIndex);

        if (calendarPrevButton) {
            calendarPrevButton.disabled = currentIndex <= 0;
        }
        if (calendarNextButton) {
            calendarNextButton.disabled = currentIndex >= lastMonthIndex;
        }
        if (calendarTodayButton) {
            calendarTodayButton.hidden = currentIndex === 0;
        }
        if (calendarNearestButton) {
            calendarNearestButton.disabled = !bookingsLoaded;
        }
        if (calendarMore) {
            calendarMore.hidden = nextIndex >= bookableMonthCount;
            if (calendarMoreMonths && !calendarMore.hidden) {
                calendarMoreMonths.textContent = formatMonthPair(nextIndex);
            }
        }

        calendarMonths?.querySelectorAll(".calendar-month-chip").forEach((chip) => {
            const index = Number(chip.dataset.monthIndex);
            const isShown = index >= currentIndex && index < nextIndex;
            chip.classList.toggle("is-active", isShown);
            chip.setAttribute("aria-pressed", String(isShown));
        });
    };

    // Posúva len samotný pás mesiacov, nie celú stránku.
    const scrollMonthStrip = () => {
        const activeChip = calendarMonths?.querySelector(".calendar-month-chip.is-active");
        if (!activeChip) {
            return;
        }
        calendarMonths.scrollTo({
            left: activeChip.offsetLeft - calendarMonths.firstElementChild.offsetLeft,
            behavior: motionAllowed() ? "smooth" : "auto",
        });
    };

    const clearSuggestion = () => {
        suggestedDates = new Set();
        suggestionNotice = "";
    };

    const renderCalendar = () => {
        calendarGrid.innerHTML = "";
        const { start: displayStart, end: displayEnd } = getDisplayedSelection();

        for (let index = 0; index < visibleMonthCount; index += 1) {
            const monthDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + index, 1);
            calendarGrid.appendChild(renderMonthGrid(monthDate, displayStart, displayEnd));
        }

        updateMonthControls();
        updateSelectionStatus();
        updateBookingPanel();

        if (pendingMonthAnimation && motionAllowed()) {
            const offset = pendingMonthAnimation > 0 ? 28 : -28;
            calendarGrid.querySelectorAll(".calendar-month").forEach((month, index) => {
                month.animate(
                    [
                        { opacity: 0, transform: `translateX(${offset}px)` },
                        { opacity: 1, transform: "translateX(0)" },
                    ],
                    { duration: 420, delay: index * 60, easing: easeOut, fill: "backwards" }
                );
            });
        }
        pendingMonthAnimation = 0;
    };

    const addRangeToBooked = (targetSet, startDate, endDate) => {
        const cursor = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
        const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
        while (cursor < end) {
            targetSet.add(formatDateKey(cursor));
            cursor.setDate(cursor.getDate() + 1);
        }
    };

    const fetchBookings = async () => {
        const rangeStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const rangeEnd = new Date(today.getFullYear(), today.getMonth() + bookableMonthCount + 1, 1);

        const timeMin = rangeStart.toISOString();
        const timeMax = rangeEnd.toISOString();
        const encodedId = encodeURIComponent(calendarId);
        const url =
            `https://www.googleapis.com/calendar/v3/calendars/${encodedId}/events` +
            `?key=${apiKey}&singleEvents=true&orderBy=startTime&timeMin=${encodeURIComponent(timeMin)}` +
            `&timeMax=${encodeURIComponent(timeMax)}`;

        try {
            const response = await fetch(url);
            if (!response.ok) {
                return;
            }
            const data = await response.json();
            const nextBooked = new Set();

            (data.items || []).forEach((event) => {
                const start = event.start?.dateTime || event.start?.date;
                const end = event.end?.dateTime || event.end?.date;
                if (!start || !end) {
                    return;
                }

                const startDate = new Date(start);
                const endDate = new Date(end);
                addRangeToBooked(nextBooked, startDate, endDate);
            });

            bookedDates = nextBooked;
            bookingsLoaded = true;
        } catch (error) {
            return;
        }
    };

    const showMonth = (index) => {
        const currentIndex = getMonthIndex(currentMonth);
        const targetIndex = Math.min(Math.max(index, 0), lastMonthIndex);
        pendingMonthAnimation = Math.sign(targetIndex - currentIndex);
        currentMonth = getBookableMonth(targetIndex);
        renderCalendar();
        scrollMonthStrip();
    };

    const goToMonth = (index) => {
        clearSuggestion();
        showMonth(index);
    };

    const showMoreMonths = () => {
        goToMonth(getMonthIndex(currentMonth) + visibleMonthCount);
        calendarHeader?.scrollIntoView({ behavior: motionAllowed() ? "smooth" : "auto", block: "start" });
        calendarMonths?.querySelector(".calendar-month-chip.is-active")?.focus({ preventScroll: true });
    };

    // Prvý termín, v ktorom sa dajú rezervovať aspoň dve noci (vrátane voľného dňa odchodu).
    const findNearestStay = () => {
        const limit = getBookableMonth(bookableMonthCount);
        const start = new Date(today);
        while (start < limit) {
            const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 2);
            if (end < limit && isRangeSelectable(start, end)) {
                return { start, end };
            }
            start.setDate(start.getDate() + 1);
        }
        return null;
    };

    const showNearestStay = () => {
        if (!bookingsLoaded) {
            return;
        }
        if (selectedStart && !selectedEnd) {
            selectedStart = null;
        }

        const stay = findNearestStay();
        if (!stay) {
            clearSuggestion();
            suggestionNotice = "V najbližších 12 mesiacoch nie je voľný termín aspoň na 2 noci. Skúste nás kontaktovať.";
            renderCalendar();
            return;
        }

        suggestedDates = new Set(getInclusiveRange(stay.start, stay.end).map(formatDateKey));
        suggestionNotice = `Najbližší voľný termín na 2 noci: ${formatDisplayDate(stay.start)} – ${formatDisplayDate(stay.end)}. Kliknite na deň príchodu a potom na deň odchodu.`;
        showMonth(getMonthIndex(stay.start));

        const firstCell = calendarGrid.querySelector(".calendar-cell.suggested");
        const rect = firstCell?.getBoundingClientRect();
        if (rect && (rect.top < 120 || rect.bottom > window.innerHeight - 40)) {
            firstCell.scrollIntoView({ behavior: motionAllowed() ? "smooth" : "auto", block: "center" });
        }
    };

    const selectDate = (date) => {
        if (!isDateSelectable(date)) {
            return;
        }

        clearSuggestion();
        hideReservationForm();

        if (!selectedStart || (selectedStart && selectedEnd)) {
            selectedStart = date;
            selectedEnd = null;
            renderCalendar();
            return;
        }

        if (compareDates(date, selectedStart) <= 0) {
            selectedStart = date;
            selectedEnd = null;
            renderCalendar();
            return;
        }

        if (!isRangeSelectable(selectedStart, date)) {
            selectedStart = date;
            selectedEnd = null;
            renderCalendar();
            return;
        }

        selectedEnd = date;
        renderCalendar();
    };

    const beginPointerSelection = (date) => {
        if (!isDateSelectable(date)) {
            return;
        }

        suppressCalendarClick = true;
        clearSuggestion();
        hideReservationForm();
        pointerSelectionStartBeforeDrag = selectedStart;
        pointerSelectionEndBeforeDrag = selectedEnd;
        pointerUsesExistingStart = Boolean(selectedStart && !selectedEnd);
        pointerAnchorDate = pointerUsesExistingStart ? selectedStart : date;
        pointerCurrentDate = date;
        pointerSelectionActive = true;
        renderCalendar();
    };

    const updatePointerSelection = (date) => {
        if (!pointerSelectionActive || !date || !isDateSelectable(date)) {
            return;
        }

        const dateKey = formatDateKey(date);
        const currentKey = pointerCurrentDate ? formatDateKey(pointerCurrentDate) : "";
        if (dateKey === currentKey) {
            return;
        }

        pointerCurrentDate = date;
        renderCalendar();
    };

    const finishPointerSelection = () => {
        if (!pointerSelectionActive || !pointerAnchorDate || !pointerCurrentDate) {
            pointerSelectionActive = false;
            pointerAnchorDate = null;
            pointerCurrentDate = null;
            pointerUsesExistingStart = false;
            pointerSelectionStartBeforeDrag = null;
            pointerSelectionEndBeforeDrag = null;
            activePointerId = null;
            return;
        }

        const resolved = getResolvedSelection(pointerAnchorDate, pointerCurrentDate, pointerUsesExistingStart);
        selectedStart = resolved.start;
        selectedEnd = resolved.end;

        pointerSelectionActive = false;
        pointerAnchorDate = null;
        pointerCurrentDate = null;
        pointerUsesExistingStart = false;
        pointerSelectionStartBeforeDrag = null;
        pointerSelectionEndBeforeDrag = null;
        activePointerId = null;
        renderCalendar();
    };

    const cancelPointerSelection = () => {
        selectedStart = pointerSelectionStartBeforeDrag;
        selectedEnd = pointerSelectionEndBeforeDrag;
        pointerSelectionActive = false;
        pointerAnchorDate = null;
        pointerCurrentDate = null;
        pointerUsesExistingStart = false;
        pointerSelectionStartBeforeDrag = null;
        pointerSelectionEndBeforeDrag = null;
        activePointerId = null;
        renderCalendar();
    };

    const getDateCellFromPoint = (clientX, clientY) => {
        const target = document.elementFromPoint(clientX, clientY);
        if (!(target instanceof HTMLElement)) {
            return null;
        }

        const dateTarget = target.closest("[data-date]");
        if (!(dateTarget instanceof HTMLElement)) {
            return null;
        }

        const dateKey = dateTarget.getAttribute("data-date");
        return dateKey ? parseDateKey(dateKey) : null;
    };

    const syncSelectionWithAvailability = () => {
        if (selectedStart && !isDateSelectable(selectedStart)) {
            resetSelection();
            return;
        }

        if (selectedStart && selectedEnd && !isRangeSelectable(selectedStart, selectedEnd)) {
            resetSelection();
        }
    };

    calendarSection.addEventListener("click", (event) => {
        event.stopPropagation();
        const target = event.target;
        if (!(target instanceof HTMLElement)) {
            return;
        }

        const control = target.closest("[data-action], [data-month-index]");
        if (control instanceof HTMLElement) {
            suppressCalendarClick = false;
            const currentIndex = getMonthIndex(currentMonth);
            if (control.dataset.monthIndex) {
                goToMonth(Number(control.dataset.monthIndex));
            } else if (control.dataset.action === "prev") {
                goToMonth(currentIndex - 1);
            } else if (control.dataset.action === "next") {
                goToMonth(currentIndex + 1);
            } else if (control.dataset.action === "today") {
                goToMonth(0);
            } else if (control.dataset.action === "more") {
                showMoreMonths();
            } else if (control.dataset.action === "nearest") {
                showNearestStay();
            }
            return;
        }

        if (suppressCalendarClick) {
            suppressCalendarClick = false;
            return;
        }

        const dateTarget = target.closest("[data-date]");
        if (dateTarget instanceof HTMLElement) {
            const dateKey = dateTarget.getAttribute("data-date");
            if (dateKey) {
                selectDate(parseDateKey(dateKey));
            }
        }
    });

    calendarSection.addEventListener("keydown", (event) => {
        const target = event.target;
        if (!(target instanceof HTMLElement) || !target.matches("[data-date]")) {
            return;
        }

        if (event.key !== "Enter" && event.key !== " ") {
            return;
        }

        event.preventDefault();
        const dateKey = target.getAttribute("data-date");
        if (!dateKey) {
            return;
        }
        selectDate(parseDateKey(dateKey));
    });

    bookingPanel?.addEventListener("click", (event) => {
        event.stopPropagation();
    });

    const continueFromMobileBookingHint = () => {
        if (!mobileBookingHintVisible) return;
        hideMobileBookingHint();
        scrollToBookingPanel();
    };

    let bookingHintTouchStart = null;
    mobileBookingHintDismiss?.addEventListener("touchstart", (event) => {
        bookingHintTouchStart = mobileBookingHintVisible && event.touches.length === 1
            ? { x: event.touches[0].clientX, y: event.touches[0].clientY }
            : null;
    }, { passive: true });

    mobileBookingHintDismiss?.addEventListener("touchmove", (event) => {
        if (event.touches.length !== 1) bookingHintTouchStart = null;
        if (mobileBookingHintVisible && event.cancelable) event.preventDefault();
    }, { passive: false });

    mobileBookingHintDismiss?.addEventListener("touchend", (event) => {
        const start = bookingHintTouchStart;
        bookingHintTouchStart = null;
        if (!start || !event.changedTouches.length) return;
        const touch = event.changedTouches[0];
        const distance = start.y - touch.clientY;
        if (distance >= 40 && distance > Math.abs(start.x - touch.clientX)) {
            if (event.cancelable) event.preventDefault();
            continueFromMobileBookingHint();
        }
    }, { passive: false });

    mobileBookingHintDismiss?.addEventListener("touchcancel", () => {
        bookingHintTouchStart = null;
    }, { passive: true });

    mobileBookingHintDismiss?.addEventListener("click", (event) => {
        event.stopPropagation();
        continueFromMobileBookingHint();
    });

    window.addEventListener("keydown", (event) => {
        if (event.key !== "Escape" || !mobileBookingHintVisible) {
            return;
        }
        hideMobileBookingHint();
    });

    reservationSection?.addEventListener("click", (event) => {
        event.stopPropagation();
    });

    calendarGrid.addEventListener("pointerdown", (event) => {
        if (event.pointerType !== "mouse") {
            return;
        }

        if (event.pointerType === "mouse" && event.button !== 0) {
            return;
        }

        const date = getDateCellFromPoint(event.clientX, event.clientY);
        if (!date) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();
        activePointerId = event.pointerId;
        if (typeof calendarGrid.setPointerCapture === "function") {
            calendarGrid.setPointerCapture(event.pointerId);
        }
        beginPointerSelection(date);
    });

    calendarGrid.addEventListener("pointermove", (event) => {
        if (!pointerSelectionActive || (activePointerId !== null && event.pointerId !== activePointerId)) {
            return;
        }

        const date = getDateCellFromPoint(event.clientX, event.clientY);
        if (!date) {
            return;
        }

        event.preventDefault();
        updatePointerSelection(date);
    });

    window.addEventListener("pointerup", (event) => {
        if (!pointerSelectionActive && activePointerId === null) {
            return;
        }

        if (activePointerId !== null && event.pointerId !== activePointerId) {
            return;
        }
        finishPointerSelection();
    });

    window.addEventListener("pointercancel", (event) => {
        if (!pointerSelectionActive && activePointerId === null) {
            return;
        }

        if (activePointerId !== null && event.pointerId !== activePointerId) {
            return;
        }
        cancelPointerSelection();
    });

    bookingGuests?.addEventListener("change", updateBookingPanel);
    bookingGuests?.addEventListener("change", () => {
        hideMobileBookingHint();
        hideReservationForm();
    });
    bookingPayment?.addEventListener("change", updateBookingPanel);
    bookingPayment?.addEventListener("change", () => {
        hideMobileBookingHint();
        hideReservationForm();
    });
    bookingClear?.addEventListener("click", () => {
        resetSelection();
        renderCalendar();
    });
    bookingSubmit?.addEventListener("click", () => {
        if (!selectedStart || !selectedEnd || !bookingGuests?.value || !bookingPayment?.value) {
            return;
        }
        hideMobileBookingHint();
        revealReservationForm();
    });

    reservationBirthDate?.addEventListener("beforeinput", (event) => {
        if (event.inputType === "insertText" && event.data && /\D/.test(event.data)) {
            event.preventDefault();
        }
    });

    reservationBirthDate?.addEventListener("input", () => {
        const formattedValue = formatBirthDateInput(reservationBirthDate.value);
        if (reservationBirthDate.value !== formattedValue) {
            reservationBirthDate.value = formattedValue;
        }
        validateBirthDate();
    });

    reservationBirthDate?.addEventListener("blur", validateBirthDate);

    reservationForm?.addEventListener("input", () => {
        if (reservationError) {
            reservationError.hidden = true;
        }
        setReservationStatus("", "");
    });

    reservationForm?.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (isSubmittingReservation) {
            return;
        }

        validateBirthDate();

        const requiredValid =
            Boolean(getInputValue(reservationFirstName)) &&
            Boolean(getInputValue(reservationLastName)) &&
            Boolean(getInputValue(reservationEmail)) &&
            Boolean(getInputValue(reservationPhone)) &&
            Boolean(getInputValue(reservationBirthDate)) &&
            isValidBirthDate(getInputValue(reservationBirthDate)) &&
            Boolean(getInputValue(reservationIdentityDocument)) &&
            Boolean(getInputValue(reservationStreet)) &&
            Boolean(getInputValue(reservationCity)) &&
            Boolean(getInputValue(reservationZip)) &&
            Boolean(getInputValue(reservationCountry)) &&
            Boolean(reservationRequiredConsent?.checked);

        if (!requiredValid || !reservationForm.reportValidity()) {
            if (reservationError) {
                reservationError.hidden = false;
            }
            return;
        }

        if (reservationError) {
            reservationError.hidden = true;
        }

        if (!reservationApiUrl) {
            setReservationStatus(
                "error",
                "Online rezervácia momentálne nefunguje. Zavolajte nám prosím na +421 905 604 540."
            );
            return;
        }

        const payload = buildReservationPayload();
        if (!payload) {
            setReservationStatus("error", "Nepodarilo sa pripraviť údaje rezervácie. Skontrolujte vybraný termín.");
            return;
        }

        setReservationSubmittingState(true);
        setReservationStatus("", "");

        try {
            let result = null;
            try {
                // text/plain = bez CORS preflightu, ktory Apps Script nepodporuje.
                const response = await fetch(reservationApiUrl, {
                    method: "POST",
                    headers: {
                        "Content-Type": "text/plain;charset=utf-8",
                    },
                    body: JSON.stringify(payload),
                });
                result = await response.json();
            } catch (error) {
                result = null;
            }

            if (result?.success === true) {
                reservationForm.reset();
                setReservationStatus(
                    "success",
                    result.message || "Rezervačná žiadosť bola odoslaná. Na email vám príde potvrdenie o prijatí."
                );
            } else if (result) {
                setReservationStatus(
                    "error",
                    `${result.message || "Rezerváciu sa nepodarilo odoslať."} Ak potrebujete pomoc, zavolajte nám na +421 905 604 540.`
                );
            } else {
                setReservationStatus(
                    "error",
                    "Nepodarilo sa overiť, či rezervácia prišla. Ak vám do pár minút nepríde potvrdzujúci email, zavolajte nám na +421 905 604 540."
                );
            }
        } finally {
            setReservationSubmittingState(false);
        }
    });

    buildMonthStrip();
    updateMonthControls();
    fetchBookings()
        .then(() => {
            syncSelectionWithAvailability();
            renderCalendar();
        })
        .catch(() => {
            renderCalendar();
        });
    setInterval(() => {
        fetchBookings().then(() => {
            syncSelectionWithAvailability();
            renderCalendar();
        });
    }, refreshIntervalMs);
})();

(() => {
    const banner = document.querySelector("#cookie-banner");
    const acceptButton = document.querySelector("#cookie-banner-accept");

    if (!banner || !acceptButton) {
        return;
    }

    const consentCookieName = "chalupka_cookie_consent";

    const getCookie = (name) => {
        const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
        return match ? decodeURIComponent(match[1]) : "";
    };

    const setCookie = (name, value, days) => {
        const expires = new Date(Date.now() + (days * 24 * 60 * 60 * 1000)).toUTCString();
        document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
    };

    if (getCookie(consentCookieName) === "accepted") {
        banner.hidden = true;
        return;
    }

    banner.hidden = false;
    acceptButton.addEventListener("click", () => {
        setCookie(consentCookieName, "accepted", 180);
        banner.hidden = true;
    });
})();

(() => {
    const video = document.querySelector("#intro-video");
    const fallbackMessage = document.querySelector("#intro-video-fallback");
    if (!video) {
        return;
    }

    const updateFullscreenState = () => {
        const isFullscreen = document.fullscreenElement === video;
        if (isFullscreen) {
            video.muted = false;
            video.controls = true;
        } else {
            video.muted = true;
            video.controls = false;
        }
    };

    const showFallback = () => {
        if (fallbackMessage) {
            fallbackMessage.hidden = false;
        }
    };

    const hideFallback = () => {
        if (fallbackMessage) {
            fallbackMessage.hidden = true;
        }
    };

    const tryPlayback = () => {
        video.muted = true;
        video.defaultMuted = true;

        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === "function") {
            playPromise.catch(showFallback);
        }
    };

    video.addEventListener("loadeddata", () => {
        hideFallback();
    });

    video.addEventListener("canplay", () => {
        tryPlayback();
    });

    video.addEventListener("playing", () => {
        hideFallback();
    });

    video.addEventListener("error", () => {
        showFallback();
    });

    document.addEventListener("fullscreenchange", updateFullscreenState);
    updateFullscreenState();

    // Video sa začne sťahovať, až keď sa k nemu návštevník priblíži.
    if (!("IntersectionObserver" in window)) {
        tryPlayback();
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
            observer.disconnect();
            tryPlayback();
        }
    }, { rootMargin: "200px 0px" });
    observer.observe(video);
})();

(() => {
    if (!document.documentElement.classList.contains("lazy-bg")) {
        return;
    }

    const load = (element) => element.classList.add("bg-loaded");
    const sections = document.querySelectorAll(".projects-image, .split-image, .social-card");
    const loadSlides = () => document.querySelectorAll(".hero-slide").forEach(load);

    if (document.readyState === "complete") {
        loadSlides();
    } else {
        window.addEventListener("load", loadSlides, { once: true });
    }

    if (!("IntersectionObserver" in window)) {
        sections.forEach(load);
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                load(entry.target);
                observer.unobserve(entry.target);
            }
        });
    }, { rootMargin: "600px 400px" });
    sections.forEach((element) => observer.observe(element));
})();

(() => {
    const items = Array.from(document.querySelectorAll(".faq-item"));
    if (items.length === 0) {
        return;
    }

    items.forEach((item) => {
        const summary = item.querySelector("summary");
        const content = item.querySelector("p");
        if (!summary || !content) {
            return;
        }

        let animation = null;
        let expanded = item.open;

        summary.addEventListener("click", (event) => {
            event.preventDefault();
            const startHeight = item.getBoundingClientRect().height;
            expanded = !expanded;
            if (animation) {
                animation.cancel();
            }

            // Measure both native layouts so paragraph margins collapse with the answer.
            item.open = expanded;
            const endHeight = item.getBoundingClientRect().height;
            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                animation = null;
                item.style.overflow = "";
                return;
            }

            item.open = true;
            item.style.overflow = "hidden";
            animation = item.animate(
                [{ height: `${startHeight}px` }, { height: `${endHeight}px` }],
                { duration: 450, easing: "cubic-bezier(0.4, 0, 0.2, 1)" }
            );
            animation.onfinish = () => {
                item.open = expanded;
                item.style.overflow = "";
                animation = null;
            };
        });
    });
})();

(() => {
    const animated = Array.from(document.querySelectorAll("[data-animate]"));
    if (animated.length === 0) {
        return;
    }

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("in-view");
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.2 }
    );

    animated.forEach((el) => observer.observe(el));
})();

(() => {
    const gallery = document.querySelector(".gallery-sections");
    const lightbox = document.querySelector(".lightbox");
    if (!gallery || !lightbox) {
        return;
    }

    const cards = Array.from(gallery.querySelectorAll(".gallery-card[data-gallery-src]"));
    const video = lightbox.querySelector(".lightbox-video");
    const image = lightbox.querySelector(".lightbox-image");
    const caption = lightbox.querySelector(".lightbox-caption");
    const count = lightbox.querySelector(".lightbox-count");
    const closeButtons = Array.from(lightbox.querySelectorAll('[data-action="close"]'));
    const prevButton = lightbox.querySelector('[data-action="prev"]');
    const nextButton = lightbox.querySelector('[data-action="next"]');
    const minZoom = 1;
    const maxZoom = 3.4;
    const clickZoom = 2.2;

    if (!image || !caption || !count) {
        return;
    }

    const items = cards.map((card) => {
        const img = card.querySelector("img");
        const label = card.querySelector(".gallery-card-label");
        return {
            src: card.getAttribute("data-gallery-src") || (img ? img.src : ""),
            isVideo: card.dataset.galleryType === "video",
            mobileSrc: card.dataset.galleryMobileSrc || "",
            alt: img ? img.getAttribute("alt") || "" : "",
            label: label ? label.textContent.trim() : "",
        };
    });

    let currentIndex = 0;
    let zoomScale = minZoom;
    let panX = 0;
    let panY = 0;
    let isPanning = false;
    let suppressClick = false;
    let suppressSwipe = false;
    let panStartX = 0;
    let panStartY = 0;
    let panStartOffsetX = 0;
    let panStartOffsetY = 0;
    let pinchStartDistance = 0;
    let pinchStartScale = minZoom;
    const activePointers = new Map();

    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

    const clampPan = () => {
        if (zoomScale <= minZoom) {
            panX = 0;
            panY = 0;
            return;
        }

        const imageWidth = image.offsetWidth * zoomScale;
        const imageHeight = image.offsetHeight * zoomScale;
        const maxPanX = Math.max(0, (imageWidth - window.innerWidth * 0.94) / 2 + 28);
        const maxPanY = Math.max(0, (imageHeight - window.innerHeight * 0.84) / 2 + 28);

        panX = clamp(panX, -maxPanX, maxPanX);
        panY = clamp(panY, -maxPanY, maxPanY);
    };

    const applyZoom = (animate = true) => {
        if (zoomScale <= minZoom + 0.02) {
            zoomScale = minZoom;
            panX = 0;
            panY = 0;
        } else {
            clampPan();
        }

        image.style.setProperty("--lightbox-zoom", zoomScale.toFixed(3));
        image.style.setProperty("--lightbox-pan-x", `${panX.toFixed(1)}px`);
        image.style.setProperty("--lightbox-pan-y", `${panY.toFixed(1)}px`);
        image.classList.toggle("is-dragging", isPanning);
        image.classList.toggle("is-zoomed", zoomScale > minZoom);
        image.classList.toggle("is-zoom-animating", animate);
        lightbox.classList.toggle("is-zoomed", zoomScale > minZoom);
    };

    const resetZoom = () => {
        zoomScale = minZoom;
        panX = 0;
        panY = 0;
        isPanning = false;
        suppressClick = false;
        suppressSwipe = false;
        activePointers.clear();
        applyZoom(false);
    };

    const zoomAt = (scale, clientX, clientY, animate = true) => {
        const nextScale = clamp(scale, minZoom, maxZoom);
        const previousScale = zoomScale;

        if (nextScale <= minZoom + 0.02) {
            zoomScale = minZoom;
            applyZoom(animate);
            return;
        }

        const rect = image.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const zoomDelta = nextScale / previousScale - 1;

        panX += (centerX - clientX) * zoomDelta;
        panY += (centerY - clientY) * zoomDelta;
        zoomScale = nextScale;
        applyZoom(animate);
    };

    const pointerDistance = () => {
        const pointers = Array.from(activePointers.values());
        if (pointers.length < 2) {
            return 0;
        }
        return Math.hypot(pointers[0].clientX - pointers[1].clientX, pointers[0].clientY - pointers[1].clientY);
    };

    const pointerCenter = () => {
        const pointers = Array.from(activePointers.values());
        if (pointers.length < 2) {
            return null;
        }
        return {
            x: (pointers[0].clientX + pointers[1].clientX) / 2,
            y: (pointers[0].clientY + pointers[1].clientY) / 2,
        };
    };

    let alternateVideoSource = "";
    const versionedVideoSource = (source) => {
        const url = new URL(source, document.baseURI);
        url.searchParams.set("v", "20260917-2");
        return url.href;
    };

    if (video) {
        video.addEventListener("error", () => {
            if (!alternateVideoSource || !lightbox.classList.contains("is-open") || video.hidden) return;
            const source = alternateVideoSource;
            alternateVideoSource = "";
            video.src = source;
            video.load();
            video.play().catch(() => {});
        });
    }

    const openAt = (index) => {
        const item = items[index];
        if (!item) {
            return;
        }
        resetZoom();
        currentIndex = index;
        alternateVideoSource = "";
        lightbox.classList.add("is-open");
        lightbox.setAttribute("aria-hidden", "false");
        document.body.classList.add("lightbox-open");
        if (video) {
            video.pause();
            video.hidden = !item.isVideo;
        }
        image.hidden = item.isVideo;
        lightbox.classList.toggle("has-video", item.isVideo);
        if (item.isVideo && video) {
            const useMobileVideo = window.matchMedia("(max-width: 1024px), (pointer: coarse)").matches;
            const source = versionedVideoSource(useMobileVideo && item.mobileSrc ? item.mobileSrc : item.src);
            const alternate = useMobileVideo ? item.src : item.mobileSrc;
            alternateVideoSource = alternate && versionedVideoSource(alternate) !== source
                ? versionedVideoSource(alternate) : "";
            video.muted = true;
            if (video.getAttribute("src") !== source || video.error) {
                video.src = source;
                video.load();
            } else {
                video.currentTime = 0;
            }
            video.play().catch(() => {});
            if (!document.fullscreenElement && lightbox.requestFullscreen) {
                lightbox.requestFullscreen().catch(() => {});
            }
        } else {
            image.src = item.src;
        }
        image.alt = item.alt;
        caption.textContent = item.label;
        count.textContent = `${index + 1} / ${items.length}`;
        updateNavState();
    };

    const close = () => {
        resetZoom();
        alternateVideoSource = "";
        if (video) video.pause();
        if (document.fullscreenElement === lightbox) document.exitFullscreen().catch(() => {});
        lightbox.classList.remove("is-open");
        lightbox.setAttribute("aria-hidden", "true");
        document.body.classList.remove("lightbox-open");
        cards[currentIndex]?.focus({ preventScroll: true });
    };

    const updateNavState = () => {
        if (prevButton) {
            const isDisabled = currentIndex === 0;
            prevButton.classList.toggle("is-disabled", isDisabled);
            prevButton.disabled = isDisabled;
        }
        if (nextButton) {
            const isDisabled = currentIndex === items.length - 1;
            nextButton.classList.toggle("is-disabled", isDisabled);
            nextButton.disabled = isDisabled;
        }
    };

    const go = (direction) => {
        const nextIndex = currentIndex + direction;
        if (nextIndex < 0 || nextIndex >= items.length) {
            return;
        }
        openAt(nextIndex);
    };

    cards.forEach((card, index) => {
        card.addEventListener("click", () => openAt(index));
    });

    closeButtons.forEach((button) => {
        button.addEventListener("click", close);
    });

    if (prevButton) {
        prevButton.addEventListener("click", () => go(-1));
    }

    if (nextButton) {
        nextButton.addEventListener("click", () => go(1));
    }

    image.addEventListener("click", (event) => {
        if (suppressClick) {
            suppressClick = false;
            return;
        }

        event.stopPropagation();

        if (zoomScale > minZoom) {
            resetZoom();
            return;
        }

        zoomAt(clickZoom, event.clientX, event.clientY);
    });

    image.addEventListener("wheel", (event) => {
        if (!lightbox.classList.contains("is-open")) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();

        const nextScale = zoomScale * Math.exp(-event.deltaY * 0.0015);
        zoomAt(nextScale, event.clientX, event.clientY, false);
    }, { passive: false });

    image.addEventListener("pointerdown", (event) => {
        if (!lightbox.classList.contains("is-open") || event.button > 0) {
            return;
        }

        image.setPointerCapture(event.pointerId);
        activePointers.set(event.pointerId, {
            clientX: event.clientX,
            clientY: event.clientY,
        });

        if (activePointers.size === 2) {
            pinchStartDistance = pointerDistance();
            pinchStartScale = zoomScale;
            suppressClick = true;
            suppressSwipe = true;
            return;
        }

        if (zoomScale <= minZoom) {
            return;
        }

        isPanning = true;
        panStartX = event.clientX;
        panStartY = event.clientY;
        panStartOffsetX = panX;
        panStartOffsetY = panY;
        applyZoom(false);
    });

    image.addEventListener("pointermove", (event) => {
        if (!activePointers.has(event.pointerId)) {
            return;
        }

        activePointers.set(event.pointerId, {
            clientX: event.clientX,
            clientY: event.clientY,
        });

        if (activePointers.size === 2 && pinchStartDistance > 0) {
            const center = pointerCenter();
            if (!center) {
                return;
            }
            suppressClick = true;
            suppressSwipe = true;
            zoomAt(pinchStartScale * (pointerDistance() / pinchStartDistance), center.x, center.y, false);
            return;
        }

        if (!isPanning) {
            return;
        }

        const deltaX = event.clientX - panStartX;
        const deltaY = event.clientY - panStartY;

        if (Math.hypot(deltaX, deltaY) > 4) {
            suppressClick = true;
        }

        panX = panStartOffsetX + deltaX;
        panY = panStartOffsetY + deltaY;
        applyZoom(false);
    });

    const releasePointer = (event) => {
        activePointers.delete(event.pointerId);
        if (activePointers.size < 2) {
            pinchStartDistance = 0;
        }
        if (activePointers.size === 0) {
            isPanning = false;
            applyZoom(false);
        }
    };

    image.addEventListener("pointerup", releasePointer);
    image.addEventListener("pointercancel", releasePointer);
    image.addEventListener("lostpointercapture", releasePointer);

    let touchStartX = 0;
    let touchStartY = 0;
    const swipeThreshold = 40;

    lightbox.addEventListener("touchstart", (event) => {
        if (!lightbox.classList.contains("is-open")) {
            return;
        }
        const touch = event.changedTouches[0];
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;
    }, { passive: true });

    lightbox.addEventListener("touchend", (event) => {
        if (!lightbox.classList.contains("is-open")) {
            return;
        }
        if (zoomScale > minZoom) {
            return;
        }
        if (suppressSwipe) {
            suppressSwipe = false;
            return;
        }
        const touch = event.changedTouches[0];
        const deltaX = touch.clientX - touchStartX;
        const deltaY = touch.clientY - touchStartY;

        if (Math.abs(deltaX) < swipeThreshold || Math.abs(deltaX) < Math.abs(deltaY)) {
            return;
        }

        go(deltaX > 0 ? -1 : 1);
    }, { passive: true });

    document.addEventListener("keydown", (event) => {
        if (!lightbox.classList.contains("is-open")) {
            return;
        }
        if (event.key === "Escape") {
            close();
        }
        if (event.key === "ArrowLeft") {
            go(-1);
        }
        if (event.key === "ArrowRight") {
            go(1);
        }
    });
})();

(() => {
    const lightbox = document.querySelector(".lightbox--info");
    if (!lightbox) {
        return;
    }

    const image = lightbox.querySelector(".lightbox-image");
    const caption = lightbox.querySelector(".lightbox-caption");
    const count = lightbox.querySelector(".lightbox-count");
    const driveButton = lightbox.querySelector("#lightbox-drive-btn");
    const walkButton = lightbox.querySelector("#lightbox-walk-btn");
    const closeButtons = Array.from(lightbox.querySelectorAll('[data-action="close"]'));
    const closeButton = lightbox.querySelector(".lightbox-close");
    let previouslyFocusedElement = null;

    if (!image || !caption || !count || !driveButton || !walkButton) {
        return;
    }

    const close = () => {
        lightbox.classList.remove("is-open");
        lightbox.setAttribute("aria-hidden", "true");
        document.body.classList.remove("lightbox-open");
        if (previouslyFocusedElement instanceof HTMLElement) {
            previouslyFocusedElement.focus({ preventScroll: true });
        }
        previouslyFocusedElement = null;
    };

    window.openMapLightbox = ({
        src,
        alt = "",
        title = "",
        description = "",
        navigationUrl = "",
        driveNavigationUrl = "",
        walkNavigationUrl = "",
        driveLabel = "Trasa",
        walkLabel = "Pešo"
    }) => {
        if (!src) {
            return;
        }
        image.src = src;
        image.alt = alt;
        count.textContent = title;
        caption.textContent = description;
        const driveUrl = driveNavigationUrl || navigationUrl || "";
        driveButton.href = driveUrl || "#";
        driveButton.hidden = !driveUrl;
        driveButton.textContent = driveUrl && walkNavigationUrl ? driveLabel || "Autom" : driveLabel || "Trasa";
        walkButton.href = walkNavigationUrl || "#";
        walkButton.toggleAttribute("hidden", !walkNavigationUrl);
        walkButton.style.display = walkNavigationUrl ? "" : "none";
        walkButton.textContent = walkLabel || "Pešo";
        previouslyFocusedElement = document.activeElement;
        lightbox.scrollTop = 0;
        lightbox.classList.add("is-open");
        lightbox.setAttribute("aria-hidden", "false");
        document.body.classList.add("lightbox-open");
        window.requestAnimationFrame(() => closeButton?.focus({ preventScroll: true }));
    };

    closeButtons.forEach((button) => {
        button.addEventListener("click", close);
    });

    document.addEventListener("keydown", (event) => {
        if (!lightbox.classList.contains("is-open")) {
            return;
        }
        if (event.key === "Escape") {
            close();
        }
    });
})();

(() => {
    const strip = document.querySelector(".social-strip");
    const prev = document.querySelector(".social-arrow.prev");
    const next = document.querySelector(".social-arrow.next");
    const progressFill = document.querySelector(".social-progress-fill");
    if (!strip) {
        return;
    }
    const hasArrowControls = Boolean(prev && next);

    const getCardStep = () => {
        const card = strip.querySelector(".social-card");
        if (!card) {
            return 0;
        }
        const gap = parseFloat(getComputedStyle(strip).columnGap || "0");
        return card.getBoundingClientRect().width + gap;
    };

    const updateProgress = () => {
        if (!progressFill) {
            return;
        }

        const maxScroll = Math.max(0, strip.scrollWidth - strip.clientWidth);
        const progress = maxScroll > 0 ? strip.scrollLeft / maxScroll : 0;
        const fillPercent = progress * 100;
        progressFill.style.width = `${fillPercent}%`;
        progressFill.style.transform = "translateX(0)";
    };

    const updateArrowState = () => {
        if (!hasArrowControls) {
            return;
        }
        const maxScroll = Math.max(0, strip.scrollWidth - strip.clientWidth);
        const atStart = strip.scrollLeft <= 1;
        const atEnd = strip.scrollLeft >= maxScroll - 1;

        prev.classList.toggle("is-disabled", atStart);
        prev.disabled = atStart;
        next.classList.toggle("is-disabled", atEnd);
        next.disabled = atEnd;
    };

    const scrollByCard = (direction) => {
        const amount = getCardStep();
        if (!amount) {
            return;
        }
        pauseAutoplayForUser();
        strip.scrollBy({ left: amount * direction, behavior: "smooth" });
    };

    const dragThreshold = 14;
    let pointerId = null;
    let pointerDown = false;
    let dragging = false;
    let suppressClick = false;
    let startX = 0;
    let startY = 0;
    let startScrollLeft = 0;
    let lastX = 0;
    let lastMoveTime = 0;
    let velocityX = 0;
    let momentumFrame = null;
    let momentumLastTime = 0;
    let autoplayTimer = null;
    let autoplayLastTime = 0;
    let autoplayDirection = 1;
    let autoplayRetryTimer = null;
    let autoplayWaitUntil = 0;
    let resumeAutoplayTimer = null;
    let carouselInView = true;
    let touchStartX = 0;
    let touchStartY = 0;
    let touchPausedAutoplay = false;
    const autoplaySpeed = 0.065;
    const autoplayEdgePause = 1200;
    const autoplayResumeDelay = 30000;

    const stopMomentum = () => {
        if (momentumFrame !== null) {
            window.cancelAnimationFrame(momentumFrame);
            momentumFrame = null;
        }
    };

    const stopAutoplay = () => {
        if (autoplayTimer !== null) {
            window.clearInterval(autoplayTimer);
            autoplayTimer = null;
        }
        if (autoplayRetryTimer !== null) {
            window.clearTimeout(autoplayRetryTimer);
            autoplayRetryTimer = null;
        }
    };

    const startAutoplay = () => {
        stopAutoplay();
        autoplayLastTime = performance.now();
        autoplayWaitUntil = 0;

        const stepAutoplay = () => {
            const maxScroll = Math.max(0, strip.scrollWidth - strip.clientWidth);
            if (maxScroll <= 1) {
                stopAutoplay();
                autoplayRetryTimer = window.setTimeout(startAutoplay, 500);
                return;
            }

            const now = performance.now();
            if (now < autoplayWaitUntil) {
                autoplayLastTime = now;
                return;
            }

            const dt = now - autoplayLastTime;
            autoplayLastTime = now;
            let nextScroll = strip.scrollLeft + autoplayDirection * autoplaySpeed * dt;

            if (nextScroll >= maxScroll) {
                nextScroll = maxScroll;
                autoplayDirection = -1;
                autoplayWaitUntil = now + autoplayEdgePause;
            } else if (nextScroll <= 0) {
                nextScroll = 0;
                autoplayDirection = 1;
                autoplayWaitUntil = now + autoplayEdgePause;
            }

            strip.scrollTo({ left: nextScroll, behavior: "auto" });
            updateProgress();
        };

        stepAutoplay();
        autoplayTimer = window.setInterval(stepAutoplay, 16);
    };

    const scheduleAutoplayStart = (delay = 120) => {
        if (!carouselInView) {
            return;
        }
        stopAutoplay();
        autoplayRetryTimer = window.setTimeout(() => {
            autoplayRetryTimer = null;
            startAutoplay();
        }, delay);
    };

    const pauseAutoplayForUser = () => {
        stopAutoplay();
        if (resumeAutoplayTimer !== null) {
            window.clearTimeout(resumeAutoplayTimer);
        }
        resumeAutoplayTimer = window.setTimeout(() => {
            resumeAutoplayTimer = null;
            startAutoplay();
        }, autoplayResumeDelay);
    };

    const snapToNearestCard = () => {
        updateProgress();
        updateArrowState();
    };

    const startMomentum = () => {
        let momentumVelocity = -velocityX;
        if (Math.abs(momentumVelocity) < 0.03) {
            snapToNearestCard();
            return;
        }

        stopMomentum();
        momentumLastTime = performance.now();

        const stepMomentum = (now) => {
            const dt = now - momentumLastTime;
            momentumLastTime = now;
            const maxScroll = Math.max(0, strip.scrollWidth - strip.clientWidth);

            strip.scrollLeft = Math.min(
                maxScroll,
                Math.max(0, strip.scrollLeft + momentumVelocity * dt)
            );

            const hitBoundary = strip.scrollLeft <= 0 || strip.scrollLeft >= maxScroll;
            momentumVelocity *= Math.pow(0.94, dt / 16);

            if (hitBoundary || Math.abs(momentumVelocity) < 0.02) {
                momentumFrame = null;
                snapToNearestCard();
                return;
            }

            momentumFrame = window.requestAnimationFrame(stepMomentum);
        };

        momentumFrame = window.requestAnimationFrame(stepMomentum);
    };

    const onPointerDown = (event) => {
        if (event.pointerType === "mouse" && event.button !== 0) {
            return;
        }
        if (event.pointerType !== "mouse") {
            return;
        }
        pauseAutoplayForUser();
        stopMomentum();
        pointerDown = true;
        dragging = false;
        pointerId = event.pointerId;
        startX = event.clientX;
        startY = event.clientY;
        startScrollLeft = strip.scrollLeft;
        lastX = event.clientX;
        lastMoveTime = performance.now();
        velocityX = 0;
        strip.classList.add("is-pointer-down");
    };

    const onPointerMove = (event) => {
        if (!pointerDown || pointerId !== event.pointerId) {
            return;
        }

        const deltaX = event.clientX - startX;
        const deltaY = event.clientY - (startY || event.clientY);
        if (!dragging && Math.abs(deltaX) > dragThreshold && Math.abs(deltaX) > Math.abs(deltaY)) {
            dragging = true;
            suppressClick = true;
            strip.classList.add("is-dragging");
        }

        if (!dragging) {
            return;
        }

        event.preventDefault();
        strip.scrollLeft = startScrollLeft - deltaX;
        const now = performance.now();
        const dt = now - lastMoveTime;
        if (dt > 0) {
            velocityX = (event.clientX - lastX) / dt;
        }
        lastX = event.clientX;
        lastMoveTime = now;
    };

    const finishPointerInteraction = (withMomentum) => {
        const hadDrag = dragging;
        pointerDown = false;
        pointerId = null;
        strip.classList.remove("is-pointer-down");
        strip.classList.remove("is-dragging");
        if (withMomentum && hadDrag) {
            startMomentum();
        }
    };

    const onPointerEnd = (event) => {
        if (pointerId !== event.pointerId) {
            return;
        }
        finishPointerInteraction(true);
    };

    const onPointerCancel = (event) => {
        if (pointerId !== event.pointerId) {
            return;
        }
        finishPointerInteraction(false);
    };

    const onTouchStart = (event) => {
        const touch = event.touches[0];
        if (!touch) {
            return;
        }
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;
        touchPausedAutoplay = false;
    };

    const onTouchMove = (event) => {
        const touch = event.touches[0];
        if (!touch || touchPausedAutoplay) {
            return;
        }

        const deltaX = touch.clientX - touchStartX;
        const deltaY = touch.clientY - touchStartY;
        if (Math.abs(deltaX) > dragThreshold && Math.abs(deltaX) > Math.abs(deltaY)) {
            touchPausedAutoplay = true;
            pauseAutoplayForUser();
        }
    };

    const onTouchEnd = () => {
        touchPausedAutoplay = false;
    };

    const onWheel = (event) => {
        if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
            pauseAutoplayForUser();
        }
    };

    strip.addEventListener("pointerdown", onPointerDown);
    strip.addEventListener("touchstart", onTouchStart, { passive: true });
    strip.addEventListener("touchmove", onTouchMove, { passive: true });
    strip.addEventListener("touchend", onTouchEnd, { passive: true });
    strip.addEventListener("touchcancel", onTouchEnd, { passive: true });
    strip.addEventListener("wheel", onWheel, { passive: true });
    strip.addEventListener("pointermove", onPointerMove);
    strip.addEventListener("pointerup", onPointerEnd);
    strip.addEventListener("pointercancel", onPointerCancel);
    strip.addEventListener("lostpointercapture", () => {
        pointerDown = false;
        pointerId = null;
        velocityX = 0;
        strip.classList.remove("is-pointer-down");
        strip.classList.remove("is-dragging");
    });
    strip.addEventListener("dragstart", (event) => {
        event.preventDefault();
    });
    strip.addEventListener("click", pauseAutoplayForUser);

    strip.addEventListener("click", (event) => {
        if (suppressClick) {
            event.preventDefault();
            event.stopPropagation();
        }
        suppressClick = false;
    });

    strip.addEventListener("pointerup", () => {
        window.setTimeout(() => { suppressClick = false; }, 50);
    });

    if (hasArrowControls) {
        prev.addEventListener("click", () => {
            stopMomentum();
            scrollByCard(-1);
        });
        next.addEventListener("click", () => {
            stopMomentum();
            scrollByCard(1);
        });
    }
    strip.addEventListener("scroll", () => {
        window.requestAnimationFrame(() => {
            updateProgress();
            updateArrowState();
        });
    });
    window.addEventListener("resize", () => {
        updateProgress();
        updateArrowState();
        if (resumeAutoplayTimer === null) {
            scheduleAutoplayStart();
        }
    });
    if ("IntersectionObserver" in window) {
        const carouselObserver = new IntersectionObserver((entries) => {
            const entry = entries[0];
            carouselInView = Boolean(entry?.isIntersecting);
            if (carouselInView && resumeAutoplayTimer === null) {
                scheduleAutoplayStart(80);
            } else if (!carouselInView) {
                stopAutoplay();
            }
        }, { threshold: 0.15 });
        carouselObserver.observe(strip);
    }
    updateProgress();
    updateArrowState();
    scheduleAutoplayStart(0);
    window.addEventListener("load", () => {
        if (resumeAutoplayTimer === null) {
            scheduleAutoplayStart();
        }
    }, { once: true });
})();

(() => {
    const bookingLinks = Array.from(
        document.querySelectorAll('.topbar .nav a[href="obsadenost.html"]')
    );
    const hero = document.querySelector(".hero");

    bookingLinks.forEach((link) => {
        link.classList.add("booking-nav-link");
        if (!link.querySelector(".booking-nav-link-label")) {
            const label = document.createElement("span");
            label.className = "booking-nav-link-label";
            label.innerHTML = link.innerHTML;

            const svgNs = "http://www.w3.org/2000/svg";
            const orbit = document.createElementNS(svgNs, "svg");
            orbit.setAttribute("class", "booking-nav-link-orbit");
            orbit.setAttribute("aria-hidden", "true");
            const rect = document.createElementNS(svgNs, "rect");
            rect.setAttribute("rx", "40");
            rect.setAttribute("ry", "40");
            rect.setAttribute("pathLength", "100");
            orbit.appendChild(rect);

            link.innerHTML = "";
            link.append(label, orbit);
        }
    });

    if (bookingLinks.length === 0 || !hero) {
        return;
    }

    // Animácia sa nikdy nespustí, keď je na odkaze myš alebo fokus,
    // a keď už beží, dobehne celá, potom sa prípadne ukáže podčiarknutie.
    const ANIMATION_MS = 4000;
    const PAUSE_MS = 7000;
    const RETRY_MS = 1500;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let hasActivated = false;
    let timerId = null;

    const isUserOnLink = () => bookingLinks.some((link) => link.matches(":hover, :focus-visible"));

    const schedule = (delay) => {
        window.clearTimeout(timerId);
        timerId = window.setTimeout(runCycle, delay);
    };

    function runCycle() {
        if (reducedMotion.matches || document.hidden || isUserOnLink()) {
            schedule(RETRY_MS);
            return;
        }
        document.body.classList.add("booking-nav-accent-on");
        timerId = window.setTimeout(() => {
            document.body.classList.remove("booking-nav-accent-on");
            schedule(PAUSE_MS);
        }, ANIMATION_MS + 100);
    }

    const stopCycle = () => {
        window.clearTimeout(timerId);
        document.body.classList.remove("booking-nav-accent-on");
    };

    const activateOnFirstScroll = () => {
        if (hasActivated || window.scrollY <= 24) {
            return;
        }
        hasActivated = true;
        runCycle();
    };

    window.addEventListener("scroll", activateOnFirstScroll, { passive: true });
    window.addEventListener("beforeunload", stopCycle);
})();

(() => {
    const toggle = document.querySelector(".menu-toggle");
    const mobileNav = document.querySelector(".mobile-nav");
    if (!toggle || !mobileNav) {
        return;
    }

    const updateState = (isOpen) => {
        document.body.classList.toggle("menu-open", isOpen);
        toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    };

    const setOpen = (isOpen) => {
        updateState(isOpen);
    };

    const syncFromWidth = () => {
        const isDesktop = window.innerWidth > 960;
        if (isDesktop) {
            updateState(false);
        }
    };

    toggle.addEventListener("click", () => {
        const isOpen = document.body.classList.contains("menu-open");
        setOpen(!isOpen);
    });

    mobileNav.addEventListener("click", (event) => {
        const target = event.target;
        if (target instanceof HTMLAnchorElement) {
            setOpen(false);
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            setOpen(false);
        }
    });

    window.addEventListener("resize", syncFromWidth);
    syncFromWidth();
})();

(() => {
    const mapCanvas = document.querySelector("#map-canvas");
    const list = document.querySelector("#mapa-list");
    const status = document.querySelector("#map-status");
    const fullscreenToggle = document.querySelector("#mapa-fullscreen-toggle");
    const fullscreenLabel = fullscreenToggle ? fullscreenToggle.querySelector(".mapa-fullscreen-label") : null;
    const zoomInButton = document.querySelector("#mapa-zoom-in");
    const zoomOutButton = document.querySelector("#mapa-zoom-out");
    const layout = document.querySelector(".mapa-layout");
    const filterButtons = Array.from(document.querySelectorAll(".mapa-filter"));
    const hasList = Boolean(list);
    const hasFilters = filterButtons.length > 0;
    if (
        !mapCanvas ||
        !status ||
        !fullscreenToggle ||
        !fullscreenLabel ||
        !zoomInButton ||
        !zoomOutButton ||
        !layout
    ) {
        return;
    }

    const fallbackLocations = [
        {
            title: "Dom\u010Dek na samote",
            description: "Hlavna lokalita",
            lat: 48.776203,
            lng: 19.655639,
            season: "always",
            url: "https://maps.google.com/?q=48.776203,19.655639"
        }
    ];

    const cfg = window.MAPA_CONFIG || {};
    const apiKey = (cfg.apiKey || "").trim();
    const mapId = (cfg.mapId || "").trim();
    const mapTypeId = String(cfg.mapTypeId || "roadmap").toLowerCase();
    const preserveCameraOnMarkerOpen = Boolean(cfg.preserveCameraOnMarkerOpen);
    const routePath = Array.isArray(cfg.routePath)
        ? cfg.routePath
            .map((point) => ({
                lat: Number(point?.lat),
                lng: Number(point?.lng)
            }))
            .filter((point) => Number.isFinite(point.lat) && Number.isFinite(point.lng))
        : [];
    const initialView = cfg.initialView && typeof cfg.initialView === "object"
        ? {
            center: cfg.initialView.center && typeof cfg.initialView.center === "object"
                ? {
                    lat: Number(cfg.initialView.center.lat),
                    lng: Number(cfg.initialView.center.lng)
                }
                : null,
            zoom: Number(cfg.initialView.zoom)
        }
        : null;
    const allLocations = Array.isArray(cfg.locations) && cfg.locations.length > 0
        ? cfg.locations.map((loc, i) => ({
            ...loc,
            id: loc.id || `loc-${i}`,
            season: String(loc.season || "summer").toLowerCase()
        }))
        : fallbackLocations;

    // Od novembra do marca sa stránka otvorí na zimných miestach.
    let activeSeason = [10, 11, 0, 1, 2].includes(new Date().getMonth()) ? "winter" : "summer";
    let map = null;
    let infoWindow = null;
    let markers = [];
    let visibleLocations = [];
    let activeId = "";
    let cameraAnimTimer = null;
    let isFullscreenMap = false;
    let routeGlow = null;
    let routeLine = null;
    let routeFlow = null;
    let routeAnimationFrame = null;
    const configuredMinZoom = Number(cfg.minZoom);
    const minAllowedZoom = Number.isFinite(configuredMinZoom) ? configuredMinZoom : 7;

    const mapStyle = [
        { elementType: "geometry", stylers: [{ color: "#e8edf3" }] },
        { elementType: "labels.text.fill", stylers: [{ color: "#6f7b88" }] },
        { elementType: "labels.text.stroke", stylers: [{ color: "#f1f5f9" }] },
        { featureType: "administrative", elementType: "geometry.stroke", stylers: [{ color: "#d6dee8" }] },
        { featureType: "poi", stylers: [{ visibility: "off" }] },
        { featureType: "road", elementType: "geometry", stylers: [{ color: "#dfe5ee" }] },
        { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#d5dde8" }] },
        { featureType: "transit", stylers: [{ visibility: "off" }] },
        { featureType: "water", elementType: "geometry", stylers: [{ color: "#c9d6ea" }] }
    ];

    const mainLocation = allLocations.find((loc) => loc.season === "always") || allLocations[0];
    const homeButton = document.querySelector("#mapa-home");
    const countLabel = document.querySelector("#mapa-count");
    const listToggle = document.querySelector("#mapa-list-toggle");

    // Bez východiska, takže Google naviguje z miesta, kde hosť práve je.
    const getDriveUrl = (loc) =>
        `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(loc.driveTo || `${loc.lat},${loc.lng}`)}&travelmode=driving`;

    // Vzdušná vzdialenosť od domčeka v kilometroch.
    const getDistanceKm = (loc) => {
        const rad = Math.PI / 180;
        const dLat = (Number(loc.lat) - Number(mainLocation.lat)) * rad;
        const dLng = (Number(loc.lng) - Number(mainLocation.lng)) * rad;
        const a = Math.sin(dLat / 2) ** 2
            + Math.cos(Number(mainLocation.lat) * rad) * Math.cos(Number(loc.lat) * rad) * Math.sin(dLng / 2) ** 2;
        return 12742 * Math.asin(Math.sqrt(a));
    };
    const formatDistance = (loc) => {
        const km = getDistanceKm(loc);
        return `${km < 10 ? km.toFixed(1).replace(".", ",") : Math.round(km)} km`;
    };

    const getVisibleLocations = () => {
        if (!hasFilters) {
            return allLocations;
        }
        return allLocations
            .filter((loc) => loc.season === "always" || loc.season === activeSeason)
            .sort((a, b) => getDistanceKm(a) - getDistanceKm(b));
    };

    const updateFilterButtons = () => {
        if (!hasFilters) {
            return;
        }
        filterButtons.forEach((btn) => {
            const isActive = btn.getAttribute("data-season-filter") === activeSeason;
            btn.classList.toggle("active", isActive);
            btn.setAttribute("aria-pressed", String(isActive));
        });
    };

    const renderList = () => {
        if (!hasList) {
            return;
        }
        const places = visibleLocations.filter((loc) => loc.season !== "always");
        list.innerHTML = places.map((loc, i) => `
            <button class="mapa-item${loc.id === activeId ? " active" : ""}" type="button" data-map-id="${loc.id}" style="--i:${Math.min(i, 8)}">
                <img class="mapa-item-photo" src="${loc.thumb || loc.image || ""}" alt="" width="72" height="72" loading="lazy" />
                <span class="mapa-item-text">
                    <span class="mapa-item-title">${loc.title || `Miesto ${i + 1}`}</span>
                    <span class="mapa-item-desc">${loc.description || ""}</span>
                </span>
                <span class="mapa-item-distance">${formatDistance(loc)}</span>
            </button>
        `).join("");
        list.scrollTo(0, 0);
        if (countLabel) {
            countLabel.textContent = `${places.length} ${places.length === 1 ? "miesto" : places.length < 5 ? "miesta" : "miest"}.`;
        }
        updateListToggle();
    };

    const updateListToggle = () => {
        if (!listToggle) {
            return;
        }
        const count = visibleLocations.filter((loc) => loc.season !== "always").length;
        const isExpanded = list.classList.contains("is-expanded");
        listToggle.setAttribute("aria-expanded", String(isExpanded));
        listToggle.textContent = isExpanded
            ? "Zobraziť menej"
            : count > 4 ? `Zobraziť všetkých ${count} miest` : "Zobraziť všetky miesta";
    };

    const setActiveCard = (id) => {
        if (!hasList) {
            return;
        }
        const cards = Array.from(list.querySelectorAll(".mapa-item"));
        cards.forEach((card) => {
            card.classList.toggle("active", card.getAttribute("data-map-id") === id);
        });
        homeButton?.classList.toggle("active", mainLocation.id === id);
        revealCard(id);
    };

    // Posunie iba samotný zoznam, nie celú stránku.
    const revealCard = (id) => {
        const card = list?.querySelector(`[data-map-id="${id}"]`);
        if (!card) {
            return;
        }
        const box = list.getBoundingClientRect();
        const rect = card.getBoundingClientRect();
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const options = { behavior: reduced ? "auto" : "smooth" };
        if (list.scrollWidth > list.clientWidth + 4) {
            options.left = list.scrollLeft + rect.left - box.left - (box.width - rect.width) / 2;
        } else if (rect.top < box.top || rect.bottom > box.bottom) {
            options.top = list.scrollTop + rect.top - box.top - (box.height - rect.height) / 2;
        } else {
            return;
        }
        list.scrollTo(options);
    };

    const isMobileLayout = () => window.matchMedia("(max-width: 960px)").matches;

    const closeInfoPanelSmooth = () => {
        if (!infoWindow) {
            return;
        }
        const panel = document.querySelector(".gm-style .gm-style-iw-c");
        if (!panel) {
            infoWindow.close();
            return;
        }
        panel.classList.add("map-iw-closing");
        window.setTimeout(() => {
            infoWindow.close();
            panel.classList.remove("map-iw-closing");
        }, 170);
    };

    const focusMainLocation = () => {
        const mainLoc = visibleLocations.find((loc) => loc.season === "always") || visibleLocations[0];
        if (!mainLoc || !map) {
            return;
        }
        const position = { lat: Number(mainLoc.lat), lng: Number(mainLoc.lng) };
        activeId = mainLoc.id;
        setActiveCard(mainLoc.id);
        map.panTo(position);
        map.setZoom(12);
        if (infoWindow) {
            infoWindow.close();
        }
    };

    const focusInitialView = () => {
        if (
            !map ||
            !initialView ||
            !initialView.center ||
            !Number.isFinite(initialView.center.lat) ||
            !Number.isFinite(initialView.center.lng) ||
            !Number.isFinite(initialView.zoom)
        ) {
            return false;
        }

        const mainLoc = visibleLocations.find((loc) => loc.season === "always") || visibleLocations[0];
        if (mainLoc) {
            activeId = mainLoc.id;
            setActiveCard(mainLoc.id);
        }

        if (cfg.fitRoute) {
            const bounds = new google.maps.LatLngBounds();
            [...visibleLocations, ...routePath].forEach((point) => {
                bounds.extend({ lat: Number(point.lat), lng: Number(point.lng) });
            });
            map.fitBounds(bounds, isMobileLayout()
                ? { top: 64, right: 26, bottom: 70, left: 62 }
                : { top: 84, right: 64, bottom: 110, left: 84 });
        } else {
            map.setCenter(initialView.center);
            map.setZoom(initialView.zoom);
        }
        if (infoWindow) {
            infoWindow.close();
        }
        return true;
    };

    const focusSeasonOverview = () => {
        if (!map || visibleLocations.length === 0) {
            return;
        }
        // Na malej mape ukáže domček a najbližšie miesta, aby neboli všetky v jednej skupine.
        const shown = isMobileLayout() ? visibleLocations.slice(0, 6) : visibleLocations;
        const bounds = new google.maps.LatLngBounds();
        shown.forEach((loc) => {
            bounds.extend({ lat: Number(loc.lat), lng: Number(loc.lng) });
        });
        map.fitBounds(bounds, isMobileLayout() ? 44 : 70);
        google.maps.event.addListenerOnce(map, "idle", () => {
            if ((map.getZoom() || minAllowedZoom) < minAllowedZoom) {
                map.setZoom(minAllowedZoom);
            }
        });
        if (infoWindow) {
            infoWindow.close();
        }
    };

    const stopRouteAnimation = () => {
        if (routeAnimationFrame !== null) {
            window.cancelAnimationFrame(routeAnimationFrame);
            routeAnimationFrame = null;
        }
    };

    const createSmoothRoutePath = (points) => {
        if (points.length < 3) {
            return points;
        }

        let smoothed = [...points];
        const passes = 5;

        for (let pass = 0; pass < passes; pass += 1) {
            const refined = [smoothed[0]];

            for (let i = 0; i < smoothed.length - 1; i += 1) {
                const current = smoothed[i];
                const next = smoothed[i + 1];

                refined.push({
                    lat: (0.75 * current.lat) + (0.25 * next.lat),
                    lng: (0.75 * current.lng) + (0.25 * next.lng)
                });

                refined.push({
                    lat: (0.25 * current.lat) + (0.75 * next.lat),
                    lng: (0.25 * current.lng) + (0.75 * next.lng)
                });
            }

            refined.push(smoothed[smoothed.length - 1]);
            smoothed = refined;
        }

        return smoothed;
    };

    const clearRouteOverlay = () => {
        stopRouteAnimation();
        [routeGlow, routeLine, routeFlow].forEach((polyline) => {
            if (polyline) {
                polyline.setMap(null);
            }
        });
        routeGlow = null;
        routeLine = null;
        routeFlow = null;
    };

    // Malé šípky po celej ceste, ktoré sa pomaly posúvajú smerom k domčeku.
    const ROUTE_ARROW_GAP = 42;
    const getRouteArrows = (offset) => ({
        icon: {
            path: "M -2.8 1.6 L 0 -1.6 L 2.8 1.6",
            scale: 1,
            strokeColor: "#ffffff",
            strokeOpacity: 1,
            strokeWeight: 2
        },
        offset: `${offset}px`,
        repeat: `${ROUTE_ARROW_GAP}px`
    });

    // Pri priblížení čiara zoslabne, aby bolo pod ňou vidieť skutočnú cestu na snímke.
    const updateRouteOpacity = () => {
        if (!routeGlow || !routeLine) {
            return;
        }
        const fade = Math.min(1, Math.max(0, ((map.getZoom() || 0) - 16.4) / 1.4));
        routeGlow.setOptions({ strokeOpacity: 0.95 - (fade * 0.7) });
        routeLine.setOptions({ strokeOpacity: 1 - (fade * 0.7) });
    };

    const createRouteOverlay = () => {
        if (!map || !window.google || routePath.length < 2) {
            return;
        }

        clearRouteOverlay();
        const smoothRoutePath = createSmoothRoutePath(routePath);

        routeGlow = new google.maps.Polyline({
            path: smoothRoutePath,
            geodesic: false,
            strokeColor: "#ffffff",
            strokeOpacity: 0.95,
            strokeWeight: isMobileLayout() ? 10 : 14,
            zIndex: 1
        });

        routeLine = new google.maps.Polyline({
            path: smoothRoutePath,
            geodesic: false,
            strokeColor: "#b07a22",
            strokeOpacity: 1,
            strokeWeight: isMobileLayout() ? 6 : 9,
            zIndex: 2
        });

        routeFlow = new google.maps.Polyline({
            path: smoothRoutePath,
            geodesic: false,
            strokeOpacity: 0,
            zIndex: 3,
            icons: [getRouteArrows(0)]
        });

        routeGlow.setMap(map);
        routeLine.setMap(map);
        routeFlow.setMap(map);
        updateRouteOpacity();

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            return;
        }

        let lastOffset = 0;
        const animateRoute = (timestamp) => {
            if (!routeFlow) {
                routeAnimationFrame = null;
                return;
            }
            const offset = Math.floor((timestamp * 0.014) % ROUTE_ARROW_GAP);
            if (offset !== lastOffset) {
                lastOffset = offset;
                routeFlow.set("icons", [getRouteArrows(offset)]);
            }
            routeAnimationFrame = window.requestAnimationFrame(animateRoute);
        };

        routeAnimationFrame = window.requestAnimationFrame(animateRoute);
    };

    // Parkovisko je len značka na mape; názov sa ukáže až pri priblížení, aby neprekrýval domček.
    let parkingContent = null;
    const updateParking = () => {
        const zoom = map.getZoom() || 0;
        parkingContent?.classList.toggle("is-hidden", zoom < 15.8);
        parkingContent?.classList.toggle("is-near", zoom >= 17.2);
    };
    const createParkingMarker = () => {
        const lat = Number(cfg.parking?.lat);
        const lng = Number(cfg.parking?.lng);
        if (!HtmlMapMarker || !Number.isFinite(lat) || !Number.isFinite(lng)) {
            return;
        }
        parkingContent = document.createElement("div");
        parkingContent.className = "map-parking";
        parkingContent.setAttribute("role", "img");
        parkingContent.setAttribute("aria-label", "Parkovisko");
        const sign = document.createElement("span");
        sign.textContent = "P";
        const label = document.createElement("small");
        label.textContent = "Parkovisko";
        parkingContent.append(sign, label);
        new HtmlMapMarker({
            position: new google.maps.LatLng(lat, lng),
            mapRef: map,
            content: parkingContent,
            onClick: () => {}
        });
        updateParking();
        map.addListener("zoom_changed", updateParking);
    };

    const toggleFullscreenMap = (forceState) => {
        isFullscreenMap = typeof forceState === "boolean" ? forceState : !isFullscreenMap;
        layout.classList.toggle("mapa-fullscreen", isFullscreenMap);
        document.body.classList.toggle("mapa-fullscreen-open", isFullscreenMap);
        fullscreenToggle.setAttribute("aria-pressed", isFullscreenMap ? "true" : "false");
        fullscreenToggle.setAttribute(
            "aria-label",
            isFullscreenMap ? "Vypnut mapu na celu obrazovku" : "Zapnut mapu na celu obrazovku"
        );
        fullscreenLabel.textContent = isFullscreenMap ? "Sp\u00E4\u0165" : "Cel\u00E1 mapa";
        window.setTimeout(() => {
            if (map && window.google && window.google.maps) {
                map.setOptions({
                    gestureHandling: isFullscreenMap ? "greedy" : "cooperative",
                    scrollwheel: isFullscreenMap
                });
                google.maps.event.trigger(map, "resize");
                if (activeId) {
                    const activeLoc = visibleLocations.find((loc) => loc.id === activeId);
                    if (activeLoc) {
                        map.panTo({ lat: Number(activeLoc.lat), lng: Number(activeLoc.lng) });
                    }
                }
            }
        }, 120);
    };

    const buildMarkerContent = (loc) => {
        const node = document.createElement("div");
        node.className = `map-pin${loc.season === "always" ? " always" : ""}`;
        node.setAttribute("role", "button");
        node.setAttribute("tabindex", "0");
        node.setAttribute("aria-label", `Otvoriť detail: ${loc.title || "Miesto"}`);

        if (loc.image) {
            const img = document.createElement("img");
            img.className = "map-pin-image";
            img.src = loc.thumb || loc.image;
            img.alt = "";
            node.appendChild(img);
        }

        const label = document.createElement("span");
        label.className = "map-pin-label";
        label.textContent = loc.pinLabel || loc.title || "Miesto";
        label.setAttribute("aria-hidden", "true");
        node.appendChild(label);

        return node;
    };

    let HtmlMapMarker = null;
    let clusters = [];
    let clusterZoom = null;
    const CLUSTER_DISTANCE = 46;

    const clearClusters = () => {
        clusters.forEach((cluster) => cluster.marker.setMap(null));
        clusters = [];
        clusterZoom = null;
    };

    const clearMarkers = () => {
        clearClusters();
        markers.forEach((entry) => {
            entry.marker.setMap(null);
        });
        markers = [];
    };

    const toWorldPixel = (position, scale) => {
        const sin = Math.sin(position.lat() * Math.PI / 180);
        return {
            x: (position.lng() / 360 + 0.5) * scale,
            y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale
        };
    };

    // Skupinu alebo bod, ktorý by zakryl domček, odsunie tesne vedľa neho.
    const getClusterPosition = (group, zoom) => {
        const scale = 256 * 2 ** zoom;
        const home = markers.find((entry) => entry.id === mainLocation.id);
        let { x, y } = group;
        if (home) {
            const homePixel = toWorldPixel(home.position, scale);
            const distance = Math.hypot(x - homePixel.x, y - homePixel.y);
            const minDistance = 58;
            if (distance < minDistance) {
                const ratio = distance > 1 ? minDistance / distance : 0;
                x = homePixel.x + (x - homePixel.x) * ratio;
                y = ratio ? homePixel.y + (y - homePixel.y) * ratio : homePixel.y + minDistance;
            }
        }
        const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * y / scale))) * 180 / Math.PI;
        return new google.maps.LatLng(lat, (x / scale - 0.5) * 360);
    };

    // Body, ktoré by sa pri danom priblížení prekrývali, sa zoskupia. Domček ostáva vždy samostatne.
    const groupMarkers = (zoom) => {
        const scale = 256 * 2 ** zoom;
        const groups = [];
        markers.forEach((entry) => {
            if (entry.id === mainLocation.id) {
                return;
            }
            const { x, y } = toWorldPixel(entry.position, scale);
            const group = groups.find((item) => Math.hypot(item.x - x, item.y - y) < CLUSTER_DISTANCE);
            if (group) {
                const size = group.entries.length;
                group.x = (group.x * size + x) / (size + 1);
                group.y = (group.y * size + y) / (size + 1);
                group.entries.push(entry);
            } else {
                groups.push({ x, y, entries: [entry] });
            }
        });
        return groups;
    };

    const zoomToEntries = (entries) => {
        const bounds = new google.maps.LatLngBounds();
        entries.forEach((entry) => bounds.extend(entry.position));
        let zoom = (map.getZoom() || minAllowedZoom) + 1;
        while (zoom < 18 && groupMarkers(zoom).some((group) => group.entries.length === entries.length && group.entries.every((entry) => entries.includes(entry)))) {
            zoom += 1;
        }
        infoWindow?.close();
        map.setZoom(zoom);
        map.panTo(bounds.getCenter());
    };

    const updateClusters = () => {
        const zoom = map ? map.getZoom() : null;
        if (!hasList || !HtmlMapMarker || !Number.isFinite(zoom) || zoom === clusterZoom) {
            return;
        }
        clearClusters();
        clusterZoom = zoom;
        markers.forEach((entry) => entry.content.classList.remove("is-clustered"));
        groupMarkers(zoom).forEach((group) => {
            const { entries } = group;
            if (entries.length === 1) {
                entries[0].marker.position = getClusterPosition(group, zoom);
                entries[0].marker.draw();
                return;
            }
            entries.forEach((entry) => entry.content.classList.add("is-clustered"));
            const names = entries.map((entry) => visibleLocations.find((loc) => loc.id === entry.id)?.title).filter(Boolean);
            const content = document.createElement("div");
            content.className = "map-pin map-cluster";
            content.setAttribute("role", "button");
            content.setAttribute("tabindex", "0");
            content.setAttribute("aria-label", `Priblížiť miesta: ${names.join(", ")}`);
            const count = document.createElement("span");
            count.className = "map-cluster-count";
            count.textContent = String(entries.length);
            const label = document.createElement("span");
            label.className = "map-pin-label";
            label.setAttribute("aria-hidden", "true");
            label.textContent = names.join(", ");
            content.append(count, label);
            clusters.push({
                ids: entries.map((entry) => entry.id),
                content,
                marker: new HtmlMapMarker({
                    position: getClusterPosition(group, zoom),
                    mapRef: map,
                    content,
                    onClick: () => zoomToEntries(entries)
                })
            });
        });
    };

    // Prepojenie karty v zozname s bodom (alebo skupinou) na mape.
    const highlightPin = (id) => {
        markers.forEach((entry) => entry.content.classList.toggle("is-linked", entry.id === id));
        clusters.forEach((cluster) => cluster.content.classList.toggle("is-linked", cluster.ids.includes(id)));
    };
    const highlightCard = (id) => {
        list?.querySelectorAll(".mapa-item").forEach((card) => {
            card.classList.toggle("is-linked", card.getAttribute("data-map-id") === id);
        });
    };

    const showOnMap = (id) => {
        const markerEntry = markers.find((item) => item.id === id);
        if (!map || !markerEntry) {
            return;
        }
        let zoom = map.getZoom() || 12;
        while (zoom < 18 && groupMarkers(zoom).some((group) => group.entries.length > 1 && group.entries.includes(markerEntry))) {
            zoom += 1;
        }
        if (zoom !== map.getZoom()) {
            map.setZoom(zoom);
        }
        map.panTo(markerEntry.position);
    };

    const placeMarkers = () => {
        if (!map || !window.google) {
            return;
        }

        if (!HtmlMapMarker) {
            HtmlMapMarker = class extends google.maps.OverlayView {
                constructor({ position, mapRef, content, onClick }) {
                    super();
                    this.position = position;
                    this.content = content;
                    this.onClick = onClick;
                    this.handleClick = (event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        this.onClick();
                    };
                    this.handleKeydown = (event) => {
                        if (event.key !== "Enter" && event.key !== " ") {
                            return;
                        }
                        event.preventDefault();
                        event.stopPropagation();
                        this.onClick();
                    };
                    this.setMap(mapRef);
                }

                onAdd() {
                    const pane = this.getPanes()?.overlayMouseTarget;
                    if (!pane) {
                        return;
                    }
                    this.content.addEventListener("click", this.handleClick);
                    this.content.addEventListener("keydown", this.handleKeydown);
                    pane.appendChild(this.content);
                }

                draw() {
                    const projection = this.getMap() ? this.getProjection() : null;
                    if (!projection) {
                        return;
                    }
                    const pixel = projection.fromLatLngToDivPixel(this.position);
                    if (!pixel) {
                        return;
                    }
                    this.content.style.left = `${pixel.x}px`;
                    this.content.style.top = `${pixel.y}px`;
                }

                onRemove() {
                    this.content.removeEventListener("click", this.handleClick);
                    this.content.removeEventListener("keydown", this.handleKeydown);
                    if (this.content.parentElement) {
                        this.content.parentElement.removeChild(this.content);
                    }
                }

                getPosition() {
                    return this.position;
                }
            };
        }

        clearMarkers();
        const bounds = new google.maps.LatLngBounds();
        visibleLocations.forEach((loc, index) => {
            const position = { lat: Number(loc.lat), lng: Number(loc.lng) };
            const latLng = new google.maps.LatLng(position.lat, position.lng);
            const content = buildMarkerContent(loc);
            if (hasList) {
                content.addEventListener("mouseenter", () => highlightCard(loc.id));
                content.addEventListener("mouseleave", () => highlightCard(""));
            }
            const marker = new HtmlMapMarker({
                position: latLng,
                mapRef: map,
                content,
                onClick: () => activateLocation(loc.id)
            });

            markers.push({ id: loc.id, marker, content, position: latLng });
            bounds.extend(position);
        });

        if (hasList) {
            updateClusters();
            return;
        }

        if (initialView && initialView.center && Number.isFinite(initialView.zoom)) {
            return;
        }

        if (visibleLocations.length > 1) {
            map.fitBounds(bounds, 70);
            google.maps.event.addListenerOnce(map, "idle", () => {
                if ((map.getZoom() || 0) > 13) {
                    map.setZoom(13);
                }
            });
        } else if (visibleLocations[0]) {
            map.setCenter({ lat: Number(visibleLocations[0].lat), lng: Number(visibleLocations[0].lng) });
            map.setZoom(13);
        }
    };

    const openLocation = (id) => {
        if (!map) {
            return;
        }
        const loc = visibleLocations.find((item) => item.id === id);
        const markerEntry = markers.find((item) => item.id === id);
        if (!loc || !markerEntry) {
            return;
        }

        activeId = id;
        setActiveCard(id);

        const markerPosition = markerEntry.marker.getPosition();
        if (typeof window.openMapLightbox === "function" && (loc.lightboxSrc || loc.lightboxText)) {
            window.openMapLightbox({
                src: loc.lightboxSrc || loc.image || "",
                alt: loc.title || "Miesto",
                title: loc.title || "Miesto",
                description: Object.prototype.hasOwnProperty.call(loc, "lightboxText")
                    ? (loc.lightboxText || "")
                    : (loc.description || ""),
                navigationUrl: loc.navigationUrl || loc.url || "",
                driveNavigationUrl: loc.driveNavigationUrl || "",
                walkNavigationUrl: loc.walkNavigationUrl || "",
                driveLabel: loc.driveLabel || (loc.walkNavigationUrl ? "Autom" : "Trasa"),
                walkLabel: loc.walkLabel || "Pešo"
            });
            return;
        }

        const keepCamera = preserveCameraOnMarkerOpen;
        if (!keepCamera) {
            if (cameraAnimTimer) {
                window.clearInterval(cameraAnimTimer);
                cameraAnimTimer = null;
            }

            map.panTo(markerPosition);
            const targetZoom = 12;
            const startZoom = map.getZoom() || targetZoom;
            const zoomDirection = startZoom < targetZoom ? 1 : -1;

            if (startZoom !== targetZoom) {
                cameraAnimTimer = window.setInterval(() => {
                    const current = map.getZoom() || targetZoom;
                    if ((zoomDirection > 0 && current >= targetZoom) || (zoomDirection < 0 && current <= targetZoom)) {
                        map.setZoom(targetZoom);
                        window.clearInterval(cameraAnimTimer);
                        cameraAnimTimer = null;
                        return;
                    }
                    map.setZoom(current + zoomDirection);
                }, 70);
            }
        }

        const links = hasList
            ? `<a href="${getDriveUrl(loc)}" target="_blank" rel="noopener noreferrer">Navigovať</a>
                ${loc.walkUrl ? `<a class="is-secondary" href="${loc.walkUrl}" target="_blank" rel="noopener noreferrer">Pešia trasa</a>` : ""}
                ${loc.web ? `<a class="is-secondary" href="${loc.web}" target="_blank" rel="noopener noreferrer">Web</a>` : ""}`
            : `<a href="${loc.url || "#"}" target="_blank" rel="noopener noreferrer">Trasa</a>`;
        const facts = Array.isArray(loc.facts) && loc.facts.length > 0
            ? `<dl class="map-balloon-facts">${loc.facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>`
            : "";
        const imageBlock = loc.image
            ? `<img class="map-balloon-image" src="${loc.image}" alt="${loc.title || "Miesto"}" />`
            : "";
        window.setTimeout(() => {
            infoWindow.setOptions({ disableAutoPan: keepCamera && !hasList });
            infoWindow.setContent(`
                <div class="map-balloon${facts ? " has-facts" : ""}">
                    ${imageBlock}
                    <h3>${loc.title || "Miesto"}</h3>
                    <p>${loc.description || ""}</p>
                    ${facts}
                    <div class="map-balloon-links">${links}</div>
                </div>
            `);
            infoWindow.setPosition(markerPosition);
            infoWindow.open({ map });
        }, 180);
    };

    const activateLocation = (id) => {
        const loc = visibleLocations.find((item) => item.id === id);
        if (!loc) {
            return;
        }

        const isMainLocation = loc.season === "always";
        if (preserveCameraOnMarkerOpen) {
            openLocation(id);
            return;
        }

        if (isMobileLayout() && !isFullscreenMap) {
            toggleFullscreenMap(true);
        }

        if (isMobileLayout() && isMainLocation) {
            focusMainLocation();
            return;
        }

        openLocation(id);
    };

    if (hasList) {
        list.addEventListener("click", (event) => {
            const btn = event.target instanceof Element ? event.target.closest("[data-map-id]") : null;
            if (!btn) {
                return;
            }
            const id = String(btn.getAttribute("data-map-id"));
            showOnMap(id);
            activateLocation(id);
            // V rozbalenom zozname na mobile je mapa nad kartami, preto sa k nej vráti.
            if (isMobileLayout() && list.classList.contains("is-expanded")) {
                const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                layout.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
            }
        });
        listToggle?.addEventListener("click", () => {
            const isExpanded = list.classList.toggle("is-expanded");
            updateListToggle();
            list.scrollTo(0, 0);
            if (!isExpanded) {
                layout.scrollIntoView({ block: "start" });
            }
        });
        const linkFromCard = (event) => {
            const card = event.target instanceof Element ? event.target.closest("[data-map-id]") : null;
            highlightPin(card ? String(card.getAttribute("data-map-id")) : "");
        };
        list.addEventListener("mouseover", linkFromCard);
        list.addEventListener("focusin", linkFromCard);
        list.addEventListener("mouseleave", () => highlightPin(""));
        list.addEventListener("focusout", () => highlightPin(""));
        homeButton?.addEventListener("click", () => {
            showOnMap(mainLocation.id);
            activateLocation(mainLocation.id);
        });
    }

    fullscreenToggle.addEventListener("click", () => {
        toggleFullscreenMap();
    });

    zoomInButton.addEventListener("click", () => {
        if (!map) {
            return;
        }
        map.setZoom((map.getZoom() || 12) + 1);
    });

    zoomOutButton.addEventListener("click", () => {
        if (!map) {
            return;
        }
        map.setZoom(Math.max(minAllowedZoom, (map.getZoom() || 12) - 1));
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && isFullscreenMap) {
            toggleFullscreenMap(false);
        }
    });

    filterButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            const season = String(btn.getAttribute("data-season-filter") || "");
            if (!season || season === activeSeason) {
                return;
            }
            activeSeason = season;
            activeId = "";
            homeButton?.classList.remove("active");
            updateFilterButtons();
            visibleLocations = getVisibleLocations();
            renderList();
            placeMarkers();
            focusSeasonOverview();
        });
    });

    const initMap = () => {
        if (!window.google || !window.google.maps || allLocations.length === 0) {
            return;
        }

        const first = allLocations[0];
        map = new google.maps.Map(mapCanvas, {
            center: { lat: Number(first.lat), lng: Number(first.lng) },
            zoom: 12,
            minZoom: minAllowedZoom,
            mapTypeId,
            isFractionalZoomEnabled: Boolean(cfg.fitRoute),
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
            disableDefaultUI: true,
            zoomControl: false,
            clickableIcons: false,
            gestureHandling: "cooperative",
            scrollwheel: false,
            ...(mapTypeId === "roadmap" ? { styles: mapStyle } : {}),
            ...(mapId ? { mapId } : {})
        });

        map.addListener("click", () => {
            closeInfoPanelSmooth();
        });

        infoWindow = new google.maps.InfoWindow();
        visibleLocations = getVisibleLocations();
        placeMarkers();
        createRouteOverlay();
        map.addListener("zoom_changed", updateRouteOpacity);
        createParkingMarker();
        status.hidden = true;
        if (hasList) {
            map.addListener("zoom_changed", updateClusters);
            focusSeasonOverview();
        } else if (!focusInitialView()) {
            focusMainLocation();
        }
    };

    updateFilterButtons();
    visibleLocations = getVisibleLocations();
    renderList();

    if (!apiKey) {
        status.hidden = false;
        status.textContent = "Doplnte spravny Google Maps API kluc v mapa.html.";
        return;
    }

    window.gm_authFailure = () => {
        status.hidden = false;
        status.textContent = "Google Maps key nema povoleny tento web v Website restrictions.";
    };

    if (window.google && window.google.maps) {
        initMap();
        return;
    }

    window.initMapaPage = initMap;
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&callback=initMapaPage&loading=async&libraries=marker`;
    script.async = true;
    script.defer = true;
    script.onerror = () => {
        status.hidden = false;
        status.textContent = "Mapa sa nepodarilo nacitat. Skontrolujte API key, Website restrictions a Maps JavaScript API.";
    };
    document.head.appendChild(script);
})();
(() => {
    const section = document.querySelector(".highlights");
    if (!section) return;
    const items = Array.from(section.querySelectorAll(".highlight-item"));
    if (items.length === 0) return;

    const TRANSITION = 700;
    const HOLD = 600;
    const STEP = TRANSITION + HOLD;
    const PAUSE = 5000;

    // Desktop reads this section as columns; compact layouts read it by rows.
    function buildSequence() {
        const positionedItems = items.map((item, i) => {
            const rect = item.getBoundingClientRect();
            return {
                index: i,
                top: Math.round(rect.top / 10) * 10,
                left: Math.round(rect.left / 10) * 10,
            };
        });
        const columnCount = new Set(positionedItems.map(item => item.left)).size;
        const isDesktopGrid = columnCount >= 3;

        return positionedItems
            .sort((a, b) => {
                if (isDesktopGrid) {
                    return (a.left - b.left) || (a.top - b.top);
                }
                return (a.top - b.top) || (a.left - b.left);
            })
            .map(item => item.index);
    }

    // set initial hidden state for entry animation
    items.forEach(item => {
        item.style.opacity = "0";
        item.style.transform = "translateY(10px)";
        item.style.transition = "opacity 0.55s ease, transform 0.55s ease";
    });

    function runEntry() {
        items.forEach((item, i) => {
            setTimeout(() => {
                item.style.opacity = "1";
                item.style.transform = "translateY(0)";
            }, i * 70);
        });

        const totalEntry = items.length * 70 + 650;
        setTimeout(() => {
            items.forEach(item => {
                item.style.transition = "";
                item.style.opacity = "";
                item.style.transform = "";
            });
            runCycle();
        }, totalEntry);
    }

    function runCycle() {
        const sequence = buildSequence();
        sequence.forEach((itemIdx, i) => {
            setTimeout(() => items[itemIdx].classList.add("hl-pop"), i * STEP);
            setTimeout(() => items[itemIdx].classList.remove("hl-pop"), i * STEP + STEP);
        });
        const cycleDuration = (sequence.length - 1) * STEP + STEP + TRANSITION + PAUSE;
        setTimeout(runCycle, cycleDuration);
    }

    const obs = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
            runEntry();
            obs.unobserve(section);
        }
    }, { threshold: 0.15 });

    obs.observe(section);
})();

// Vlastné rozbaľovacie zoznamy v štýle stránky. Pôvodný <select> zostáva skrytý
// a drží hodnotu, takže formulár a výpočet ceny fungujú bez zmeny.
(() => {
    const selects = document.querySelectorAll(".booking-panel-field select");
    if (!selects.length) {
        return;
    }
    let openPicker = null;

    selects.forEach((select, pickerIndex) => {
        const wrapper = document.createElement("div");
        wrapper.className = "nice-select";
        const button = document.createElement("button");
        button.type = "button";
        button.className = "nice-select-button";
        button.setAttribute("aria-haspopup", "listbox");
        button.setAttribute("aria-expanded", "false");
        const buttonLabel = document.createElement("span");
        button.append(buttonLabel);
        const list = document.createElement("ul");
        list.className = "nice-select-list";
        list.setAttribute("role", "listbox");
        list.id = `nice-select-list-${pickerIndex}`;
        list.tabIndex = -1;
        button.setAttribute("aria-controls", list.id);
        const labelText = select.closest("label")?.querySelector("span")?.textContent?.trim();
        if (labelText) {
            button.setAttribute("aria-label", labelText);
            list.setAttribute("aria-label", labelText);
        }

        const items = [...select.options].map((option, index) => {
            const item = document.createElement("li");
            item.className = "nice-select-option";
            item.setAttribute("role", "option");
            item.id = `${list.id}-${index}`;
            item.textContent = option.textContent;
            item.dataset.value = option.value;
            if (!option.value) {
                item.classList.add("is-placeholder");
            }
            list.append(item);
            return item;
        });
        let activeIndex = 0;

        const sync = () => {
            const current = select.selectedIndex;
            buttonLabel.textContent = select.options[current]?.textContent || "";
            button.classList.toggle("is-placeholder", !select.value);
            items.forEach((item, index) => item.setAttribute("aria-selected", String(index === current)));
        };
        const setActive = (index) => {
            activeIndex = Math.max(0, Math.min(items.length - 1, index));
            items.forEach((item, i) => item.classList.toggle("is-active", i === activeIndex));
            list.setAttribute("aria-activedescendant", items[activeIndex].id);
            items[activeIndex].scrollIntoView({ block: "nearest" });
        };
        const close = (focusButton = false) => {
            if (!wrapper.classList.contains("is-open")) {
                return;
            }
            wrapper.classList.remove("is-open");
            button.setAttribute("aria-expanded", "false");
            if (openPicker === close) {
                openPicker = null;
            }
            if (focusButton) {
                button.focus();
            }
        };
        const open = () => {
            if (openPicker && openPicker !== close) {
                openPicker();
            }
            openPicker = close;
            wrapper.classList.add("is-open");
            button.setAttribute("aria-expanded", "true");
            setActive(Math.max(0, select.selectedIndex));
            list.focus({ preventScroll: true });
        };
        const choose = (index) => {
            if (select.selectedIndex !== index) {
                select.selectedIndex = index;
                select.dispatchEvent(new Event("input", { bubbles: true }));
                select.dispatchEvent(new Event("change", { bubbles: true }));
            }
            sync();
            close(true);
        };

        button.addEventListener("click", (event) => {
            event.preventDefault();
            if (wrapper.classList.contains("is-open")) {
                close(true);
            } else {
                open();
            }
        });
        button.addEventListener("keydown", (event) => {
            if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
                event.preventDefault();
                open();
            }
        });
        list.addEventListener("keydown", (event) => {
            if (event.key === "ArrowDown") {
                setActive(activeIndex + 1);
            } else if (event.key === "ArrowUp") {
                setActive(activeIndex - 1);
            } else if (event.key === "Home") {
                setActive(0);
            } else if (event.key === "End") {
                setActive(items.length - 1);
            } else if (event.key === "Enter" || event.key === " ") {
                choose(activeIndex);
            } else if (event.key === "Escape") {
                close(true);
            } else if (event.key === "Tab") {
                close();
                return;
            } else {
                return;
            }
            event.preventDefault();
        });
        list.addEventListener("click", (event) => {
            event.preventDefault();
            const item = event.target.closest(".nice-select-option");
            if (item) {
                choose(items.indexOf(item));
            }
        });
        list.addEventListener("mousemove", (event) => {
            const item = event.target.closest(".nice-select-option");
            if (item && items.indexOf(item) !== activeIndex) {
                setActive(items.indexOf(item));
            }
        });
        list.addEventListener("focusout", (event) => {
            if (!wrapper.contains(event.relatedTarget)) {
                close();
            }
        });
        select.addEventListener("change", sync);
        select.form?.addEventListener("reset", () => window.setTimeout(sync));

        select.classList.add("nice-select-native");
        select.tabIndex = -1;
        select.setAttribute("aria-hidden", "true");
        select.after(wrapper);
        wrapper.append(button, list);
        sync();
    });

    document.addEventListener("pointerdown", (event) => {
        if (openPicker && !event.target.closest(".nice-select")) {
            openPicker();
        }
    });
})();
