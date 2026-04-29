$(function () {
    // swap from celsium to farenheit and vice versa
    const $temperatureScaleChange = $("#celsium-farenheit-button");

    // search elements
    const $searchButton = $("#search-button");
    const $searchBar = $("#search-bar");
    const $cityDropdown = $("#city-dropdown");
    const $searchSection = $("#search-section");

    // use current location button
    const $useLocationButton = $("#use-loaction-button");

    // hourly forecast elements
    const $hourlyLabelElement = $("#hourly-label");
    const $hourCards = $("#hourly-indicator .hour");

    // current location and last update time elements
    const $placeElement = $("#place");
    const $updatedElement = $("#updated");

    // in div id=temperature
    const $iconElement = $("#icon");
    const $tempElement = $("#temp");

    // in div id=additional-information
    const $weatherConditionElement = $("#weather-condition");
    const $feelsLikeElement = $("#feels-like");

    // in div id=more-info
    const $humidityElement = $("#humidity");
    const $windElement = $("#wind");
    const $pressureElement = $("#pressure");
    const $precipElement = $("#precip");

    // in div id=footer-info
    const $lastUpdateElement = $("#last-update");
    const $coordsElement = $("#coords");

    // 7-day forecast elements
    const $dayNameAndDateElements = $(".day-name-and-date");
    const $dayWeatherSunriseSunsetElements = $(".day-weather-sunrise-sunset");
    const $minMaxTemperatureElements = $(".min-max-temperature");

    const $infoToggle = $("#info-toggle");
    const $infoFooter = $("#information-people");

    // API used from Open-Meteo
    // https://open-meteo.com/
    // ALL RIGHTS RESERVED!
    // USED FOR NON-COMMERCIAL PURPOSES ONLY!

    const storageKey = "weather_now_last_location";
    const refreshMS = 120000; // 2 min

    const defaultLocation = {
        name: "Sofia",
        country: "BG",
        latitude: 42.6977,
        longitude: 23.3219
    };

    const weatherCodeMap = {
        0: "Clear sky",
        1: "Mainly clear",
        2: "Partly cloudy",
        3: "Overcast",
        45: "Fog",
        48: "Depositioniting rime fog",
        51: "Light drizzle",
        53: "Moderate drizzle",
        55: "Dense drizzle",
        56: "Light freezing drizzle",
        57: "Dense freezing drizzle",
        61: "Slight rain",
        63: "Moderate rain",
        65: "Heavy rain",
        66: "Light freezing rain",
        67: "Heavy freezing rain",
        71: "Slight snow fall",
        73: "Moderate snow fall",
        75: "Heavy snow fall",
        77: "Snow grains",
        80: "Slight rain showers",
        81: "Moderate rain showers",
        82: "Violent rain showers",
        85: "Slight snow showers",
        86: "Heavy snow showers",
        95: "Thunderstorm", // *
        96: "Thunderstorm with slight hail", // *
        99: "Thunderstorm with heavy hail" // *
    };
    // (*) Thunderstorm forecast with hail is only available in Central Europe

    function iconFromCode(code) {
        if (code === 0) return "./img/weather/sunny.png";
        if (code === 1 || code === 2) return "./img/weather/sunny_cloudly.png";
        if (code === 3) return "./img/weather/cloudy.png";
        if (code === 45 || code === 48) return "./img/weather/foggy.png";
        if (code === 51 || code === 53 || code === 55 || code === 61 || code === 63 || code === 65 || code === 80 || code === 81 || code === 82) return "./img/weather/light_rainy.png";
        if (code === 56 || code === 57 || code === 66 || code === 67) return "./img/weather/light_rainy.png";
        if (code === 71 || code === 73 || code === 75 || code === 77 || code === 85 || code === 86) return "./img/weather/snowy.png";
        if (code === 95 || code === 96 || code === 99) return "./img/weather/thunderstorm.png";
        return "./img/weather/cloudy.png"; // default unknown value
    }

    function isFarenheit() {
        return $temperatureScaleChange.text().trim() === "°F";
    }

    function getTemperatureUnit() {
        return isFarenheit() ? "°F" : "°C";
    }

    function switchUnitFromCelsiumToFarenheit() {
        $hourlyLabelElement.text(isFarenheit() ? "Imperial (°F, mph)" : "Metric (°C, km/h)");
    }

    function saveLastLocation(location) {
        try {
            localStorage.setItem(storageKey, JSON.stringify(location));
            return Boolean(localStorage.getItem(storageKey));
        } catch (e) {
            return false;
        }
    }

    function loadLastLocation() {
        try {
            const dataStorage = localStorage.getItem(storageKey);
            if (!dataStorage) {
                return defaultLocation;
            }

            const obj = JSON.parse(dataStorage);
            if (!obj || typeof obj.latitude !== "number" || typeof obj.longitude !== "number") {
                return defaultLocation;
            }

            return obj;
        } catch (e) {
            return defaultLocation;
        }
    }

    // Because Open-Meteo has no reverse from coords -> city
    // Using Nominatim API
    // https://nominatim.org/release-docs/develop/api/Reverse/    (function used)
    // ALL RIGHTS RESERVED!

    async function getCityLocationFromCoords(lat, lon) {
        try {
            const data = await $.getJSON("https://nominatim.openstreetmap.org/reverse", {
                lat: lat,
                lon: lon,
                format: "json"
            });

            const addr = data.address || {};
            return addr.city || addr.town || addr.village || addr.municipality || addr.county || "Unknown";
        } catch (e) {
            return "Unknown";
        }
    }

    // HH:MM 24-hour format
    function formatTime(iso) {
        if (!iso || typeof iso !== "string") {
            return "";
        }

        const dateTime = new Date(iso);
        if (isNaN(dateTime.getTime())) {
            return "";
        }

        return dateTime.toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false
        });
    }

    // DD/MM/YYYY format
    function formatDate(iso) {
        if (!iso || typeof iso !== "string") {
            return "";
        }

        const dateTime = new Date(iso);
        if (isNaN(dateTime.getTime())) {
            return "";
        }

        return dateTime.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        });
    }

    function formatDayNameAndMonthDay(dateString) {
        const dt = new Date(dateString + "T00:00:00");

        const weekday = dt.toLocaleDateString("en-GB", {
            weekday: "long"
        });
        const dayMonth = dt.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short"
        });

        return weekday + ", " + dayMonth;
    }

    function formatSunrise(sunriseIso) {
        return formatTime(sunriseIso);
    }

    function formatSunset(sunsetIso) {
        return formatTime(sunsetIso);
    }

    function returnSunriseAndSunsetText(sunriseIso, sunsetIso) {
        const sunrise = formatSunrise(sunriseIso);
        const sunset = formatSunset(sunsetIso);
        return `Sunrise: ${sunrise} | Sunset: ${sunset}`;
    }

    function buildWeatherURL(location) {
        return "https://api.open-meteo.com/v1/forecast?" + $.param({
            latitude: location.latitude,
            longitude: location.longitude,
            timezone: "auto",
            forecast_days: 7,
            temperature_unit: isFarenheit() ? "fahrenheit" : "celsius",
            windspeed_unit: isFarenheit() ? "mph" : "kmh",
            current: "temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,pressure_msl,wind_speed_10m",
            hourly: "temperature_2m,precipitation_probability,wind_speed_10m",
            daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset"
        });
    }

    // get hourly data for next 24 hours
    function getHourlyData(data) {
        const times = data.hourly.time;
        const temps = data.hourly.temperature_2m;
        const precips = data.hourly.precipitation_probability;
        const winds = data.hourly.wind_speed_10m;
        const units = data.hourly_units.wind_speed_10m;
        const currentTime = data.current.time;
        let currentIndex = times.indexOf(currentTime);

        if (currentIndex === -1) {
            currentIndex = 0;
        }

        $hourCards.each(function (i) {
            if (i >= 24) {
                return false;
            }

            const index = currentIndex + i;
            if (index >= times.length) {
                return false;
            }

            const $card = $(this);
            const hour = formatTime(times[index]);
            const date = formatDate(times[index]);
            const hourOnly = hour.slice(0, 2);

            $card.find(".time").text(`${hourOnly}h - ${date}`);
            $card.find(".degrees").text(Math.round(temps[index]) + getTemperatureUnit());
            $card.find(".precipitation").text(
                precips[index] === null || precips[index] === undefined
                    ? "Precip: --"
                    : "Precip: " + precips[index] + "%"
            );
            $card.find(".windy").text(Math.round(winds[index]) + " " + units);
        });
    }

    function dailyVisualisation(data) {
        const daily = data.daily;
        const days = daily.time;
        const sunrise = daily.sunrise;
        const sunset = daily.sunset;
        const minTemp = daily.temperature_2m_min;
        const maxTemp = daily.temperature_2m_max;
        const codes = daily.weather_code;

        $dayNameAndDateElements.each(function (i) {
            const $dayNameAndDate = $(this);
            const $dayWeatherSunriseSunset = $dayWeatherSunriseSunsetElements.eq(i);
            const $minMaxTemperature = $minMaxTemperatureElements.eq(i);

            if (i >= days.length) {
                $dayNameAndDate.text("");
                $dayWeatherSunriseSunset.text("");
                $minMaxTemperature.text("");
                return;
            }

            const codeNum = Number(codes[i]);
            const weatherText = weatherCodeMap[codeNum] || "";

            $dayNameAndDate.text(formatDayNameAndMonthDay(days[i]));
            $dayWeatherSunriseSunset.text(weatherText + " | " + returnSunriseAndSunsetText(sunrise[i], sunset[i]));
            $minMaxTemperature.text(`${Math.round(minTemp[i])}${getTemperatureUnit()} / ${Math.round(maxTemp[i])}${getTemperatureUnit()}`);
        });
    }

    let selectedLocation = loadLastLocation() || defaultLocation;

    async function fetchAndDisplayWeather(location) {
        try {
            const data = await $.getJSON(buildWeatherURL(location));
            showAllInformation(data, location);
            getHourlyData(data);
            dailyVisualisation(data);
            saveLastLocation(location);
        } catch (error) {
            console.error("There has been a problem with your fetch operation:", error);
        }
    }

    async function searchCity(query) {
        try {
            const data = await $.getJSON("https://geocoding-api.open-meteo.com/v1/search", {
                name: query,
                count: 5,
                language: "en",
                format: "json"
            });

            return data.results || [];
        } catch (error) {
            console.error("There has been a problem with your fetch operation:", error);
            return [];
        }
    }

    function clearCity() {
        $cityDropdown.empty().prop("hidden", true).hide();
    }

    function selectCityLocationFromResults(result) {
        selectedLocation = {
            name: result.name || "Unknown",
            country: result.country_code || "",
            latitude: Number(result.latitude),
            longitude: Number(result.longitude)
        };
    }

    function showCityDropdown(results) {
        clearCity(); // for last input

        if (!results || !results.length) {
            return;
        }

        $cityDropdown.prop("hidden", false).show(); // now show the results if something written

        $.each(results, function (_, result) {
            const $button = $("<button>", {
                type: "button",
                class: "city-option"
            });

            const countryCode = result.country_code || "";
            const adminRegion = result.admin1 ? " • " + result.admin1 : "";

            $("<div>").text(result.name || "Unknown").appendTo($button);
            $("<div>").text(countryCode + adminRegion).appendTo($button);

            $button.on("click", function () {
                selectCityLocationFromResults(result);

                const countryText = selectedLocation.country ? ", " + selectedLocation.country : "";
                $searchBar.val(selectedLocation.name + countryText);

                clearCity();
                fetchAndDisplayWeather(selectedLocation);
            });

            $cityDropdown.append($button);
        });
    }

    async function showWhileTyping() {
        const query = $searchBar.val().trim();

        if (query.length < 1) {
            clearCity();
            return;
        }

        const resultate = await searchCity(query);
        showCityDropdown(resultate);
    }

    function showAllInformation(data, location) {
        const current = data.current;
        const currentUnits = data.current_units;
        const weatherCodeMapNumber = Number(current.weather_code);
        const unit = getTemperatureUnit();

        $iconElement.attr({
            src: iconFromCode(weatherCodeMapNumber),
            alt: weatherCodeMap[weatherCodeMapNumber] || "weather"
        });

        // section current-location-weather-card > place-wrap
        $placeElement.text(location.name + (location.country ? ", " + location.country : " "));
        $updatedElement.text("Updated " + formatTime(current.time) + " " + formatDate(current.time));

        // section current-location-weather-card > place-information
        $tempElement.text(Math.round(Number(current.temperature_2m)) + unit);
        $feelsLikeElement.text("Feels like " + Math.round(Number(current.apparent_temperature)) + unit);

        // section current-location-weather-card > additional-information
        $weatherConditionElement.text(weatherCodeMap[weatherCodeMapNumber] || "Unexpected");

        // section current-location-weather-card > more-info
        $humidityElement.text(Math.round(Number(current.relative_humidity_2m)) + currentUnits.relative_humidity_2m);
        $windElement.text(Math.round(Number(current.wind_speed_10m)) + " " + currentUnits.wind_speed_10m);
        $pressureElement.text(Math.round(Number(current.pressure_msl)) + " " + currentUnits.pressure_msl);

        if (isNaN(Number(current.precipitation))) {
            $precipElement.text("- " + currentUnits.precipitation);
        } else {
            $precipElement.text(Number(current.precipitation).toFixed(1) + " " + currentUnits.precipitation);
        }

        // section footer-info
        $lastUpdateElement.text("Last update: " + formatTime(current.time) + " " + formatDate(current.time));
        $coordsElement.text(`Lat: ${location.latitude.toFixed(3)}, Lon: ${location.longitude.toFixed(3)}`);
    }

    $temperatureScaleChange.on("click", function () {
        $temperatureScaleChange.text(isFarenheit() ? "°C" : "°F");
        switchUnitFromCelsiumToFarenheit();
        fetchAndDisplayWeather(selectedLocation);
    });

    $searchButton.on("click", function () {
        showWhileTyping();
    });

    $searchBar.on("keydown", function (event) {
        if (event.key === "Enter") {
            showWhileTyping();
        }
    });

    let typingTimer;
    $searchBar.on("input", function () {
        clearTimeout(typingTimer);
        typingTimer = setTimeout(function () {
            showWhileTyping();
        }, 500);
    });

    $(document).on("click", function (event) {
        if (!$cityDropdown.prop("hidden") &&
                $searchSection.length &&
                !$searchSection.is(event.target) &&
                $searchSection.has(event.target).length === 0) {
            clearCity();
        }
    });

    $useLocationButton.on("click", function () {
        if (!navigator.geolocation) {
            console.log("Error finding your geolocation!");
            return;
        }

        $useLocationButton.prop("disabled", true);

        navigator.geolocation.getCurrentPosition(
            async function (position) {
                const cityName = await getCityLocationFromCoords(position.coords.latitude, position.coords.longitude);

                selectedLocation = {
                    name: cityName,
                    country: "",
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                };

                clearCity();
                fetchAndDisplayWeather(selectedLocation);

                $useLocationButton.prop("disabled", false);
            },
            function () {
                $useLocationButton.prop("disabled", false);
                console.log("Location permission denied.");
            },
            { enableHighAccuracy: true, timeout: 100000, maximumAge: 300000 }
        );
    });

    if ($infoToggle.length && $infoFooter.length) {
        $infoToggle.on("click", function () {
            const isOpen = !$infoFooter.hasClass("is-open");

            $infoFooter.toggleClass("is-open", isOpen);
            $infoFooter.toggleClass("collapsed", !isOpen);

            $infoToggle.toggleClass("is-open", isOpen);
            $infoToggle.attr("aria-expanded", String(isOpen));
        });
    }

    fetchAndDisplayWeather(selectedLocation);

    setInterval(function () {
        fetchAndDisplayWeather(selectedLocation);
    }, refreshMS);
});
