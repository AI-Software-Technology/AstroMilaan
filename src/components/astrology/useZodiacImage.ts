import { useState, useEffect } from 'react';
import { ZodiacSignSlug } from '../../types';
import { ZODIAC_SIGN_MAP, ZODIAC_SIGNS } from '../../data/horoscopeData';
import { ASSETS } from '../../data/mockData';

export const ZODIAC_IMAGE_MAP: Record<ZodiacSignSlug, string> = {
  aries: 'https://i.ibb.co/pvLq4m55/Ornate-Golden-Aries-Ram-Mandala.png',
  taurus: 'https://i.ibb.co/wNxDgxtc/Golden-Taurus-Zodiac-Medallion.png',
  gemini: 'https://i.ibb.co/Y7k7YBrz/Gemini-Twins-in-Celestial-Gold.png',
  cancer: 'https://i.ibb.co/4Ztm72DD/Ornate-Golden-Cancer-Zodiac-Emblem.png',
  leo: 'https://i.ibb.co/hJqm9LN6/Regal-Leo-Zodiac-Emblem.png',
  virgo: 'https://i.ibb.co/chD0SQdd/Luminous-Virgo-Zodiac-Emblem.png',
  libra: 'https://i.ibb.co/fG4C9mWd/Ornate-Golden-Libra-Celestial-Emblem.png',
  scorpio: 'https://i.ibb.co/cXJmdvK7/Golden-Scorpio-Celestial-Emblem.png',
  sagittarius: 'https://i.ibb.co/SDvB7kDz/Golden-Sagittarius-Archer-Zodiac-Emblem.png',
  capricorn: 'https://i.ibb.co/DHT6QpLs/Golden-Capricorn-Goat-in-Cosmic-Frame.png',
  aquarius: 'https://i.ibb.co/BHHRY9sD/Ornate-Aquarius-Water-Bearer-Zodiac-Emblem.png',
  pisces: 'https://i.ibb.co/ns0mfS2k/Golden-Pisces-Koi-Constellation.png'
};

export function useZodiacImage(sign: ZodiacSignSlug) {
  const [imageUrl, setImageUrl] = useState<string>(() => {
    const meta = ZODIAC_SIGN_MAP[sign] || ZODIAC_SIGNS[0];
    return meta?.imageUrl || ZODIAC_IMAGE_MAP[sign] || ASSETS.horoscopeAriesArt;
  });

  useEffect(() => {
    const meta = ZODIAC_SIGN_MAP[sign] || ZODIAC_SIGNS[0];
    const resolvedUrl = meta?.imageUrl || ZODIAC_IMAGE_MAP[sign] || ASSETS.horoscopeAriesArt;
    setImageUrl(resolvedUrl);
  }, [sign]);

  return { imageUrl, ZODIAC_IMAGE_MAP };
}
