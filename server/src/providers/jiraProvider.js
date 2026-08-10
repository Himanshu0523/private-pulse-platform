const { fetchMetascraper } = require('../utils/metascraper');

const fetchMetadata = async (url) => {
  try {
    const meta = await fetchMetascraper(url);
    const issueKeyMatch = url.match(/\/browse\/([A-Z0-9]+-\d+)/i) || url.match(/([A-Z0-9]+-\d+)/i);
    const issueKey = issueKeyMatch ? issueKeyMatch[1].toUpperCase() : 'JIRA Issue';

    return {
      title: meta.title ? `${issueKey}: ${meta.title}` : issueKey,
      description: meta.description || 'Jira Issue Details',
      image: meta.image || '',
      extraData: {
        siteName: 'Jira',
        favicon: 'https://cdn.icon-icons.com/icons2/2699/PNG/512/atlassian_jira_logo_icon_170511.png',
        canonical: meta.canonical || url,
        provider: 'Jira',
        issueKey,
        status: 'In Progress',
      },
    };
  } catch (err) {
    return {
      title: 'Jira Ticket',
      description: url,
      image: '',
      extraData: {
        siteName: 'Jira',
        provider: 'Jira',
      },
    };
  }
};

module.exports = { fetchMetadata };
