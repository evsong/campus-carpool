// components/weather-card/weather-card.js
Component({
  properties: {
    temperature: {
      type: Number,
      value: 25
    },
    weatherType: {
      type: String,
      value: '晴'
    },
    weatherIcon: {
      type: String,
      value: '☀️'
    },
    isBadWeather: {
      type: Boolean,
      value: false
    },
    humidity: {
      type: String,
      value: '--'
    },
    windScale: {
      type: String,
      value: '--'
    },
    airQuality: {
      type: String,
      value: '--'
    }
  },

  data: {},

  methods: {
    onCardTap() {
      this.triggerEvent('cardtap', {
        temperature: this.data.temperature,
        weatherType: this.data.weatherType
      });
    }
  }
});
