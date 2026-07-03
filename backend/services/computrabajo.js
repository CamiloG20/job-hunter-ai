export async function searchJobs(keywords = []) {
  const results = [];
  const keyword = keywords[0] || 'desarrollador';
  // Search in Pichincha (Quito)
  const query = encodeURIComponent(keyword.toLowerCase().replace(/\s+/g, '-'));
  const url = `https://ec.computrabajo.com/trabajo-de-${query}-en-pichincha`;

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html'
      }
    });

    if (!response.ok) return [];

    const html = await response.text();
    
    // Very basic Regex to extract job boxes
    // Computrabajo usually puts jobs inside <article class="box_offer">
    const articleRegex = /<article[^>]*class="box_offer"[^>]*>([\s\S]*?)<\/article>/g;
    let match;
    let count = 0;

    while ((match = articleRegex.exec(html)) !== null && count < 10) {
      const articleHtml = match[1];
      
      const titleMatch = articleHtml.match(/<a[^>]*class="js-o-link[^>]*>([\s\S]*?)<\/a>/);
      const urlMatch = articleHtml.match(/href="([^"]+)"/);
      const companyMatch = articleHtml.match(/<a[^>]*class="fc_base[^>]*>([\s\S]*?)<\/a>/);
      const locationMatch = articleHtml.match(/<p[^>]*class="fs16[^>]*>([\s\S]*?)<\/p>/);
      const descMatch = articleHtml.match(/<p[^>]*class="mt10[^>]*>([\s\S]*?)<\/p>/);

      if (titleMatch && urlMatch) {
        let title = titleMatch[1].replace(/<[^>]+>/g, '').trim();
        let link = urlMatch[1];
        if (!link.startsWith('http')) link = `https://ec.computrabajo.com${link}`;
        
        let company = companyMatch ? companyMatch[1].trim() : 'Empresa Confidencial';
        let desc = descMatch ? descMatch[1].replace(/<[^>]+>/g, '').trim() : '';

        results.push({
          id: `compu_${link.split('/').pop().split('?')[0] || count}`,
          source: 'Computrabajo EC',
          title: title,
          company: company,
          location: 'Quito, Pichincha',
          modality: 'Remoto/Presencial', // Needs detail view for exact
          salary: null,
          description: desc,
          url: link,
          stack: '',
          fetched_at: new Date().toISOString()
        });
        count++;
      }
    }
  } catch (e) {
    console.error('Computrabajo error:', e.message);
  }

  return results;
}
