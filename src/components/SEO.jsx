import React from "react"
import { graphql, useStaticQuery } from "gatsby"
import advertising from "../../data/advertising.json"

export default function SEO({ title = "Explore open-source organizations", description = "Find organizations across GSoC, LFX, Summer of Bitcoin, Outreachy, C4GT and more. Search by technology, topic and participation year.", path = "/", noindex = false, children }) {
  const { site } = useStaticQuery(graphql`query OpenOrganizationsSiteUrl { site { siteMetadata { siteUrl } } }`)
  const origin = site.siteMetadata.siteUrl
  const fullTitle = `${title} | OpenOrganizations`
  const publisher = process.env.GATSBY_ADSENSE_CLIENT || advertising.publisherId || ''
  return <>
    <html lang="en" />
    <title>{fullTitle}</title>
    <meta name="description" content={description} />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#dc6b18" />
    {/^ca-pub-\d{16}$/.test(publisher) && <meta name="google-adsense-account" content={publisher} />}
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="canonical" href={`${origin}${path}`} />
    <meta property="og:title" content={fullTitle} />
    <meta property="og:description" content={description} />
    <meta property="og:type" content="website" />
    <meta property="og:url" content={`${origin}${path}`} />
    <meta property="og:site_name" content="OpenOrganizations" />
    <meta property="og:image" content={`${origin}/social/openorganizations-landscape-v3.jpg`} />
    <meta property="og:image:type" content="image/jpeg" />
    <meta name="twitter:title" content={fullTitle} />
    <meta name="twitter:description" content={description} />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="OpenOrganizations directory in a browser window with seven mentorship program logos under a spotlight" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:image" content={`${origin}/social/openorganizations-landscape-v3.jpg`} />
    <meta name="twitter:image:alt" content="Find your open source community with OpenOrganizations" />
    {noindex && <meta name="robots" content="noindex,follow" />}
    {children}
  </>
}
