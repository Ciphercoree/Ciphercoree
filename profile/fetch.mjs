// Reads public GitHub numbers into profile/data/github.json. Needs GITHUB_TOKEN; without one it does nothing.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const here = new URL('.', import.meta.url), { username } = JSON.parse(readFileSync(new URL('config.json', here))), token = process.env.GITHUB_TOKEN;
if (!token) { console.log('No GITHUB_TOKEN, so the cards will use sample data.'); process.exit(0); }
const query = `query($login:String!){user(login:$login){followers{totalCount} pullRequests{totalCount} issues{totalCount}
  repositories(first:100,privacy:PUBLIC,ownerAffiliations:OWNER,isFork:false){totalCount nodes{stargazerCount languages(first:20,orderBy:{field:SIZE,direction:DESC}){edges{size node{name color}}}}}
  contributionsCollection{commitContributionsByRepository(maxRepositories:100){repository{isPrivate} contributions{totalCount}} contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}`;
const r = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { authorization: 'bearer ' + token, 'content-type': 'application/json', 'user-agent': 'profile-cards' }, body: JSON.stringify({ query, variables: { login: username } }) });
const { data, errors } = await r.json(); if (!r.ok || errors || !data?.user) throw new Error('GitHub did not answer: ' + JSON.stringify(errors || r.status));
const u = data.user, c = u.contributionsCollection, langs = {};
for (const repo of u.repositories.nodes) for (const { size, node } of repo.languages.edges) (langs[node.name] ||= { name: node.name, color: node.color || '#888888', size: 0 }).size += size;
const LEVEL = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
mkdirSync(new URL('data/', here), { recursive: true });
writeFileSync(new URL('data/github.json', here), JSON.stringify({
  commits: c.commitContributionsByRepository.filter(x => !x.repository.isPrivate).reduce((n, x) => n + x.contributions.totalCount, 0), pulls: u.pullRequests.totalCount, issues: u.issues.totalCount, followers: u.followers.totalCount,
  repos: u.repositories.totalCount, stars: u.repositories.nodes.reduce((n, x) => n + x.stargazerCount, 0), languages: Object.values(langs).sort((a, b) => b.size - a.size),
  total: c.contributionCalendar.totalContributions, weeks: c.contributionCalendar.weeks.map(w => w.contributionDays.map(d => ({ date: d.date, count: d.contributionCount, level: LEVEL[d.contributionLevel] }))),
}, null, 1));
console.log('Saved your GitHub numbers.');
