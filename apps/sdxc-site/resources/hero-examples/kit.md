```sh {% title="Terminal" %}
sdxc create blog
cd blog
sdxc scaffold post title body published_at
sdxc make job posts/publish-scheduled --cron "*/5 * * * *"
sdxc run db migrate
sdxc routes -g posts
sdxc doctor
sdxc deploy --dry-run
```
