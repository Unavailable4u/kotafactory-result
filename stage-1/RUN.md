# RUN.md
To build and start the service:

```bash
docker build -t exposure-service .
docker run -e PORT=3000 -p 3000:3000 exposure-service
```
