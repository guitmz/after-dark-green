const thread = document.getElementById('disqus_thread');
window.disqus_config = function () {
  this.page.url = thread.dataset.url;
  this.page.identifier = thread.dataset.url;
  this.page.title = thread.dataset.title;
};

const embed = document.createElement('script');
embed.src = `https://${thread.dataset.shortname}.disqus.com/embed.js`;
embed.setAttribute('data-timestamp', Date.now());
document.head.appendChild(embed);
