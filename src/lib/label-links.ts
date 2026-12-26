// Public label channels and canonical identity. Safe to import anywhere.
const RAW_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.trim();

export const LABEL_LINKS = {
    domain: '1vizionrcrds.com',
    siteUrl: RAW_SITE_URL && /^https?:\/\//i.test(RAW_SITE_URL)
        ? RAW_SITE_URL.replace(/\/+$/, '')
        : 'https://1vizionrcrds.com',
    email: process.env.LABEL_CONTACT_EMAIL?.trim() || 'vizion.wealth@1vizionrcrds.com',
    suno: 'https://suno.com/@1vizionrecords',
    youtube: 'https://www.youtube.com/@1vizionrcrds',
    youtubeChannelId: 'UClSFPI6egiUZwGnoXwy9GFw',
} as const;
