import React from 'react'
import {Link} from 'gatsby'
export default function JourneyNav(){return <nav className="journey-nav" aria-label="Contributor tools">{[['/start/','Find your project'],['/issues/','Find an issue'],['/learn/','Learn'],['/workspace/','Your workspace']].map(([to,label])=><Link key={to} to={to} activeClassName="is-current">{label}</Link>)}</nav>}
