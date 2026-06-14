FROM mcr.microsoft.com/mssql/server:2022-latest
USER root
COPY . /migrations
RUN chmod +x /migrations/init.sh
USER mssql
ENTRYPOINT ["/bin/sh", "/migrations/init.sh"]
