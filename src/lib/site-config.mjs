export const productionOrigin = 'https://specs.selfactor.io'
export const siteOrigin = new URL(process.env.DSA_SPEC_SITE || productionOrigin).origin
