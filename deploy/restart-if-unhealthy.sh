#!/bin/sh
# Lives on the server at /home/ubuntu/adplaylist-web/ (copied there by the
# deploy workflow, which also adds it to cron, every minute).
#
# Docker restarts a container that exits, but not one that hangs. On
# 2026-12-30 the website sat at its memory limit without being killed and
# stayed down until someone restarted it by hand.
# Only ever touches the website's own container.
if [ "$(docker inspect -f '{{.State.Health.Status}}' adplaylist-web 2>/dev/null)" = unhealthy ]; then
  logger -t adplaylist-web "unhealthy, restarting"
  docker restart -t 5 adplaylist-web
fi >/dev/null 2>&1
