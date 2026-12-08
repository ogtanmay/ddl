import { GameState, Season, TimePeriod, Weather } from '../types';

// Cozy 10-minute full day cycle: 1440 game minutes / 600 real seconds = 2.4 game minutes per real second
export const GAME_MINUTES_PER_REAL_SECOND = 2.4;

const SEASONS: Season[] = ['Summer', 'Monsoon', 'Winter'];

export class TimeWeatherSystem {
  static getTimePeriod(minuteOfDay: number): TimePeriod {
    if (minuteOfDay >= 300 && minuteOfDay < 720) return 'morning'; // 5:00 AM - 11:59 AM
    if (minuteOfDay >= 720 && minuteOfDay < 1020) return 'afternoon'; // 12:00 PM - 4:59 PM
    if (minuteOfDay >= 1020 && minuteOfDay < 1200) return 'evening'; // 5:00 PM - 7:59 PM
    return 'night'; // 8:00 PM - 4:59 AM
  }

  static formatClock(minuteOfDay: number): string {
    const m = Math.floor(minuteOfDay) % 1440;
    const hour24 = Math.floor(m / 60);
    const min = Math.floor(m % 60);
    const period = hour24 >= 12 ? 'PM' : 'AM';
    const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    return `${hour12}:${min.toString().padStart(2, '0')} ${period}`;
  }

  static getPhaseLabel(minuteOfDay: number): string {
    if (minuteOfDay >= 330 && minuteOfDay < 460) return 'Sunrise';
    if (minuteOfDay >= 460 && minuteOfDay < 720) return 'Morning';
    if (minuteOfDay >= 720 && minuteOfDay < 980) return 'Afternoon';
    if (minuteOfDay >= 980 && minuteOfDay < 1140) return 'Sunset';
    return 'Night';
  }

  static getAmbientTint(minuteOfDay: number, weather: Weather): { color: number; alpha: number } {
    // Subtle watercolor atmospheric wash overlaid on Phaser scene
    if (minuteOfDay >= 330 && minuteOfDay < 460) {
      // Sunrise warm rose-gold
      return { color: 0xf4a261, alpha: 0.14 };
    }
    if (minuteOfDay >= 460 && minuteOfDay < 980) {
      if (weather === 'Rain') return { color: 0x456278, alpha: 0.22 };
      if (weather === 'Cloudy') return { color: 0x8ea0ab, alpha: 0.12 };
      return { color: 0xfff3d6, alpha: 0.04 };
    }
    if (minuteOfDay >= 980 && minuteOfDay < 1140) {
      // Sunset vermilion-amber
      return { color: 0xd96b38, alpha: 0.22 };
    }
    // Night indigo wash
    return { color: 0x1b2845, alpha: weather === 'Rain' ? 0.44 : 0.36 };
  }

  static rollWeather(season: Season, day: number): Weather {
    const seed = (day * 37 + season.length * 13) % 100;
    if (season === 'Monsoon') {
      if (seed < 48) return 'Rain';
      if (seed < 80) return 'Cloudy';
      return 'Sunny';
    }
    if (season === 'Winter') {
      if (seed < 14) return 'Rain';
      if (seed < 42) return 'Cloudy';
      return 'Sunny';
    }
    // Summer
    if (seed < 16) return 'Rain';
    if (seed < 36) return 'Cloudy';
    return 'Sunny';
  }

  static advanceMinutes(state: GameState, deltaGameMinutes: number): { newDayStarted: boolean } {
    state.minuteOfDay += deltaGameMinutes;
    let newDayStarted = false;
    while (state.minuteOfDay >= 1440) {
      state.minuteOfDay -= 1440;
      this.startNewDay(state);
      newDayStarted = true;
    }
    return { newDayStarted };
  }

  static skipToNextMorning(state: GameState): void {
    state.minuteOfDay = 360; // 6:00 AM
    this.startNewDay(state);
    state.energy = 100;
  }

  static skipHours(state: GameState, hours: number): { newDayStarted: boolean } {
    state.energy = Math.min(100, state.energy + hours * 12);
    return this.advanceMinutes(state, hours * 60);
  }

  private static startNewDay(state: GameState): void {
    state.day += 1;
    state.talkedTodayNpcIds = [];
    state.giftedTodayNpcIds = [];
    state.teaShop.dailyEarnings = 0;

    // Advance season every 7 in-game days
    const seasonIndex = Math.floor((state.day - 1) / 7) % SEASONS.length;
    state.season = SEASONS[seasonIndex];
    state.weather = this.rollWeather(state.season, state.day);

    // Reset daily watering unless it's raining at dawn
    for (const plot of state.farmPlots) {
      plot.watered = state.weather === 'Rain';
    }
  }
}
