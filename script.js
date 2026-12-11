document.addEventListener("DOMContentLoaded", function() {

    document.getElementById("searchButton")
        .addEventListener("click", searchCity);

    document.getElementById("cityInput")
        .addEventListener("keydown", function(event) {
            if (event.key === "Enter") {
                searchCity();
            }
        });
});


async function searchCity() {

    let city = document.getElementById("cityInput").value.trim();

    if (!city) {
        document.getElementById("message").textContent =
            "Please enter a city first!";
        return;
    }

    document.getElementById("message").textContent =
        "Tuning in to your destination...";

    document.getElementById("cityName").textContent = "";
    document.getElementById("temperature").textContent = "";
    document.getElementById("weatherDescription").textContent = "";
    document.getElementById("radioStations").innerHTML = "";
    document.getElementById("imageCredit").textContent = "";

    const cityImage = document.getElementById("cityImage");
    cityImage.style.display = "none";
    cityImage.removeAttribute("src");

    try {

        let location = await getCity(city);

        document.getElementById("cityName").textContent =
            location.name + ", " + location.country;

        let results = await Promise.allSettled([
            getWeather(location.name, location.country),
            getLocalRadio(location.name, location.country),
            getCityImage(location.name),
            getCityNews(location.name)
        ]);

        if (results[0].status === "fulfilled") {
            displayWeather(results[0].value);
        } else {
            document.getElementById("temperature").textContent =
                "Weather unavailable";
            console.error("Weather error:", results[0].reason);
        }

        if (results[1].status === "fulfilled") {
            displayRadio(results[1].value);
        } else {
            document.getElementById("radioStations").textContent =
                "Radio stations could not be loaded.";
            console.error("Radio error:", results[1].reason);
        }

        if (results[2].status === "fulfilled") {
            displayImage(results[2].value);
        } else {
            document.getElementById("imageCredit").textContent =
                "City image unavailable.";
            console.error("Image error:", results[2].reason);
        }

        if (results[3].status === "fulfilled") {
            displayNews(results[3].value);
        }

        document.getElementById("message").textContent =
            "Your destination is ready. Enjoy the journey!";

    } catch (error) {

        console.error(error);

        document.getElementById("message").textContent =
            "City not found. Please try another destination.";
    }
    const newsResult = results[3];

    if (newsResult.status === "fulfilled") {
        displayNews(newsResult.value.headlines);
    } else {
        console.error("News request failed:", newsResult.reason);
    }
    
}

async function getCity(city) {

    const url =
        "https://geocoding-api.open-meteo.com/v1/search?name="
        + encodeURIComponent(city)
        + "&count=1&language=en&format=json";

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("City search failed");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("City not found");
    }

    return data.results[0];
}

async function getWeather(city, country) {

    const location = encodeURIComponent(city + "," + country);

    const url ="https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/" + cityInput.value

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Weather API request failed");
    }

    const data = await response.json();

    return data.currentConditions;
}


function displayWeather(weather) {

    document.getElementById("temperature").textContent =
        Math.round(weather.temp) + "°C";

    document.getElementById("weatherDescription").textContent =
        weather.conditions;
}


async function getCityNews(city) {

    const response = await fetch(
        `/api/city-news?city=${encodeURIComponent(city)}`
    );

    if (!response.ok) {
        throw new Error("Could not retrieve city news.");
    }

    const data = await response.json();

    return data.headlines;
}

function displayNews(headlines) {

    const newsElements = [
        "newsLine1",
        "newsLine2",
        "newsLine3",
        "newsLine4",
        "newsLine5",
        "newsLine6"
    ];

    console.log("Headlines received by frontend:", headlines);
    console.log("Number of headlines:", headlines.length);

    newsElements.forEach((id, index) => {

        const element = document.getElementById(id);

        if (!element) {
            console.warn("Missing HTML element:", id);
            return;
        }

        element.textContent = headlines[index] || "";

    });
}

async function getLocalRadio(city, country) {

    const url = new URL(
        "https://de1.api.radio-browser.info/json/stations/search"
    );

    url.search = new URLSearchParams({
        name: city,
        country: country,
        limit: "10",
        hidebroken: "true",
        order: "clickcount",
        reverse: "true"
    });

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Radio search failed");
    }

    const stations = await response.json();

    return stations.filter(function(station) {
        return station.url_resolved &&
               station.lastcheckok === 1;
    });
}


let radioIsOn = false;
let selectedStation = null;
let radioAudio = null;



function displayRadio(stations) {

    const container = document.getElementById("radioStations");
    const audioContainer = document.getElementById("radioAudioContainer");

    const stationName = document.getElementById("stationName");
    const radioStatus = document.getElementById("radioStatus");

    const powerButton = document.getElementById("powerButton");
    const volumeSlider = document.getElementById("volumeSlider");
    const volumeValue = document.getElementById("volumeValue");

    container.innerHTML = "";
    audioContainer.innerHTML = "";

    radioIsOn = false;
    selectedStation = null;
    radioAudio = null;

    powerButton.classList.remove("on");
    powerButton.setAttribute("aria-pressed", "false");

    stationName.textContent = "SELECT A CHANNEL";
    radioStatus.textContent = "RADIO OFF";

    if (stations.length === 0) {
        radioStatus.textContent = "NO STATIONS FOUND";
        return;
    }

    radioAudio = document.createElement("audio");

    radioAudio.volume = volumeSlider.value / 100;

    audioContainer.appendChild(radioAudio);


    powerButton.onclick = function() {

        radioIsOn = !radioIsOn;
        
        document.getElementById("radioDisplay")
            .classList.toggle("display-on", radioIsOn);

        if (radioIsOn) {

            powerButton.classList.add("on");
            powerButton.setAttribute("aria-pressed", "true");

            if (selectedStation) {
                playSelectedStation();
            } else {
                radioStatus.textContent = "SELECT A CHANNEL";
            }

        } else {

            powerButton.classList.remove("on");
            powerButton.setAttribute("aria-pressed", "false");

            radioAudio.pause();

            radioStatus.textContent = "RADIO OFF";
        }
    };


    volumeSlider.oninput = function() {

        let volume = volumeSlider.value / 100;

        radioAudio.volume = volume;

        volumeValue.textContent = volumeSlider.value + "%";
    };


    stations.slice(0, 2).forEach(function(station, index) {

        let knob = document.createElement("button");
        knob.classList.add("channel-knob");

        let number = document.createElement("span");
        number.classList.add("channel-number");
        number.textContent = "CH 0" + (index + 1);

        let name = document.createElement("span");
        name.classList.add("channel-name");
        name.textContent = station.name;

        knob.appendChild(number);
        knob.appendChild(name);

        knob.setAttribute("aria-pressed", "false");

        knob.addEventListener("click", function() {

    
            selectedStation = station;

            document.querySelectorAll(".channel-knob").forEach(
                function(button) {
                    button.classList.remove("active");
                    button.setAttribute("aria-pressed", "false");
                }
            );

            knob.classList.add("active");
            knob.setAttribute("aria-pressed", "true");

            stationName.textContent = station.name;

            if (radioIsOn) {
                playSelectedStation();
            } else {
                radioStatus.textContent = "RADIO OFF - PRESS POWER";
            }

        });

        container.appendChild(knob);
    });

    volumeValue.textContent = volumeSlider.value + "%";
}


function playSelectedStation() {

    if (!radioAudio || !selectedStation || !radioIsOn) {
        return;
    }

    radioStatus.textContent = "TUNING IN...";

    radioAudio.src = selectedStation.url_resolved;
    radioAudio.load();

    radioAudio.play().then(function() {

        radioStatus.textContent = "NOW PLAYING";

    }).catch(function(error) {

        console.error("Radio playback error:", error);

        radioStatus.textContent = "STREAM UNAVAILABLE";
    });
}


async function getCityImage(city) {

    const response = await fetch(
        `/api/city-image?city=${encodeURIComponent(city)}`
    );

    if (!response.ok) {
        throw new Error("Could not get city image.");
    }

    return await response.json();
}



function displayImage(image) {

    const cityImage = document.getElementById("cityImage");
    const credit = document.getElementById("imageCredit");

    if (!image) {
        credit.textContent = "No city image found.";
        return;
    }

    cityImage.src = image.image;
    cityImage.style.display = "block";

    credit.innerHTML = "";

    let link = document.createElement("a");
    link.href = image.photographerPage;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = image.photographer;

    credit.appendChild(link);

    credit.appendChild(document.createTextNode(" / "));

    let source = document.createElement("a");
    source.href = image.page;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    source.textContent = "Unsplash";

    credit.appendChild(source);
}