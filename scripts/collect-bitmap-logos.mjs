import { writeFile } from 'node:fs/promises';

// Official sites or the corresponding developer's App Store artwork.
const logos = {
  'welab-bank-official.png': 'https://www.welab.bank/uploads/We_Lab_Bank_logo_en_b54140e004.png',
  'fusion.jpg': 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/66/e1/e0/66e1e0f2-4367-580a-ac1e-fc8a62cc170f/AppIcon-0-0-1x_U007ephone-0-1-0-0-sRGB-85-220.png/512x512bb.jpg',
  'airstar.jpg': 'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/b9/2a/ed/b92aed9f-38e1-a3a5-39eb-27b26ffc6da9/Bank-Airstar-HK-0-0-1x_U007epad-0-1-sRGB-85-220.png/512x512bb.jpg',
  'pao.jpg': 'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/97/2d/5d/972d5d7e-7eee-d3b0-7e00-6ca83a2fa0d5/AppIcon-0-0-1x_U007ephone-0-1-0-85-220.png/512x512bb.jpg',
  'fsm.jpg': 'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/ec/3b/af/ec3bafd8-2282-5f72-d36b-eae7446f6f82/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg',
  'ifast.jpg': 'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/1b/52/e0/1b52e076-59b5-2bdc-8adb-17b08d67bd33/AppIcon-0-0-1x_U007emarketing-0-11-0-85-220.png/512x512bb.jpg',
  'fiat24.png': 'https://www.fiat24.com/img/apple-touch-icon.png',
  'myfin.jpg': 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/c5/0b/3c/c50b3c3c-7f85-7a10-cd0e-4775ec6777d4/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg',
  'victory.png': 'https://www.victorysec.com.hk/favicon.png',
  'longbridge.jpg': 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/bb/dd/9f/bbdd9f0a-0f91-7e8d-c819-bed1bebda4b5/AppIcon-0-0-1x_U007epad-0-11-0-85-220.png/512x512bb.jpg',
  'usmart.jpg': 'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/9a/db/61/9adb61df-aebd-622c-47f0-7141693e52ac/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/512x512bb.jpg',
  'hafoo.jpg': 'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/00/1f/ce/001fce8d-5ddc-54ff-daf1-e001ff82f162/AppIcon-1x_U007emarketing-0-7-0-85-220-0.png/512x512bb.jpg',
};
for (const [name, url] of Object.entries(logos)) {
  const r = await fetch(url);
  if (!r.ok) throw Error(`${name}: HTTP ${r.status}`);
  const bytes = Buffer.from(await r.arrayBuffer());
  const png = bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
  const jpg = bytes[0] === 0xff && bytes[1] === 0xd8;
  if (!(name.endsWith('.png') ? png : jpg)) throw Error(`${name}: unexpected file type`);
  await writeFile(new URL(`../public/logos/${name}`, import.meta.url), bytes);
  console.log(name, url);
}
