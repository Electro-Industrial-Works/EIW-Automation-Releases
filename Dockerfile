FROM nginxinc/nginx-unprivileged:stable-alpine

COPY . /srv/site/
WORKDIR /srv/site

# Case-insensitive checkouts merge Help and help. The app links to lowercase.
USER root
RUN mv nginx.conf /etc/nginx/conf.d/default.conf && \
    sh container-origin.sh && rm container-origin.sh && \
    if [ ! -d relaywork/help ]; then mv relaywork/Help relaywork/help; fi && \
    test -f relaywork/help/index.html && test -d relaywork/help/assets

USER 101:101
EXPOSE 8080
ENTRYPOINT ["nginx"]
CMD ["-g", "daemon off;"]
