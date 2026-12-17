import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

interface HeroSlide {
  id: number;
  eyebrow: string;
  firstLine: string;
  secondLine: string;
  description: string;
  badge: string;
  imageDescription: string;
}

@Component({
  imports: [RouterLink],
  selector: 'app-home-page',
  templateUrl: './home.html',
})
export class HomePage implements OnInit, OnDestroy {
  protected readonly slides: readonly HeroSlide[] = [
    {
      id: 1,
      eyebrow: 'FROM ROOT TO ROUTINE',
      firstLine: 'Herbs, roots',
      secondLine: '& golden oils',
      description: 'Traditional botanical inspiration, thoughtfully brought into the everyday.',
      badge: 'PURE BOTANICALS',
      imageDescription: 'Illustrated amber botanical bottles and jars',
    },
    {
      id: 2,
      eyebrow: 'A LITTLE SOMETHING TO SHARE',
      firstLine: 'A little nature,',
      secondLine: 'ready to share',
      description: 'Considered herbal blends and small rituals, wrapped up for someone special.',
      badge: 'MADE TO SHARE',
      imageDescription: 'Illustrated gift boxes with herbal products',
    },
    {
      id: 3,
      eyebrow: 'PURE · HERBAL · HANDCRAFTED',
      firstLine: 'Rooted in',
      secondLine: "nature's goodness",
      description: 'Small-batch herbal blends and botanical oils for your own daily rhythm.',
      badge: 'A DAILY RITUAL',
      imageDescription: 'Illustrated botanical oils with a leafy branch',
    },
  ];

  protected readonly currentSlideIndex = signal(0);
  protected readonly currentSlide = computed(() => this.slides[this.currentSlideIndex()]);
  protected readonly autoplayPaused = signal(false);

  protected readonly productRanges = [
    {
      category: 'HERBAL TEAS',
      name: 'Daily wellness blends',
      description: 'Comforting infusions inspired by familiar botanicals.',
      icon: '✳',
      style: 'tea',
    },
    {
      category: 'NATURAL JUICES',
      name: 'Fresh-pressed blends',
      description: 'Bright, fruit-forward combinations for everyday sipping.',
      icon: '◉',
      style: 'juice',
    },
    {
      category: 'VEGETABLE POWDERS',
      name: 'Convenient powders',
      description: 'Simple plant-based additions for your kitchen routine.',
      icon: '❋',
      style: 'powder',
    },
    {
      category: 'HERBAL BLENDS',
      name: 'Traditional spice mixes',
      description: 'Thoughtful herbal blends made for familiar cooking.',
      icon: '✿',
      style: 'blend',
    },
  ] as const;

  protected readonly ingredients = [
    { name: 'Ashwagandha', note: 'A traditional botanical, selected with care.', icon: 'A' },
    { name: 'Tulsi', note: 'A familiar herb with a long place in daily routines.', icon: 'T' },
    { name: 'Turmeric', note: 'A golden kitchen staple in many traditions.', icon: 'Tu' },
    { name: 'Amla', note: 'A bright botanical ingredient, thoughtfully sourced.', icon: 'Am' },
  ] as const;

  private rotationTimer: number | undefined;

  ngOnInit(): void {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.rotationTimer = window.setInterval(() => {
        if (!this.autoplayPaused()) {
          this.nextSlide();
        }
      }, 7000);
    }
  }

  ngOnDestroy(): void {
    if (this.rotationTimer !== undefined) {
      window.clearInterval(this.rotationTimer);
    }
  }

  protected nextSlide(): void {
    this.currentSlideIndex.update((index) => (index + 1) % this.slides.length);
  }

  protected previousSlide(): void {
    this.currentSlideIndex.update((index) => (index - 1 + this.slides.length) % this.slides.length);
  }

  protected selectSlide(index: number): void {
    this.currentSlideIndex.set(index);
  }

  protected toggleAutoplay(): void {
    this.autoplayPaused.update((paused) => !paused);
  }
}
