---
title: "Running Tor Proxy with Docker"
description: "A 2020 experiment with Tor on Arch Linux and Docker, with updated notes on port exposure and the limits of proxy privacy."
lastmod: 2026-12-13
date: 2020-07-05T15:45:06+05:30
tags: ["tor", "docker", "opsec", "privacy"]
favorite: true
---

> **Update (December 2026):** This post documents a 2020 experiment. The package versions, build log and image size are historical. I've corrected the Docker example to publish the port only on the host's loopback interface. See [Docker's port publishing documentation](https://docs.docker.com/engine/network/port-publishing/) for version-specific limitations.

Today I was testing [dns-tor-proxy][dns-tor-proxy] which required a SOCKS5 Tor proxy and realized I never ran a Tor service on my current machine. I use [Tor browser][tor-browser] almost daily for browsing websites I have absolutely no trust on, but not the standalone Tor proxy. In this article, I will try to set one up using the system package as well as inside a Docker container.

## What is a Tor proxy?

A Tor SOCKS5 proxy routes connections from applications configured to use it through the Tor network.

Using a proxy alone doesn't block trackers or prevent a site from recognizing your account, cookies or browser fingerprint. Applications may also resolve names locally. Read more about [how Tor works][tor-architecture].

## Arch Linux

Tor is available in the Arch package repository and can be simply installed by:

```shell
# Install Tor
$ sudo pacman -S tor
...
# Start the service
$ sudo systemctl start tor

# Check whether the service is running
$ sudo netstat -tunlp | grep tor
tcp     0   0   127.0.0.1:9050  0.0.0.0:*   LISTEN  3808529/tor
```

We see above that installing `tor` through `pacman` set up the systemd service as well. Jump to [Using the proxy](#using-the-proxy) for the demo.

## Debian/Ubuntu

For distribution-specific instructions, see the [Tor Project's installation guide][tor-debian-install].

## Docker

We will be building a very lightweight Docker image to reduce footprint.

Let's start with the Tor configuration,

```shell
SocksPort 0.0.0.0:9050
```

This listens on all interfaces **inside the container**. The host binding below is separate. Other containers on the same Docker network may still reach this listener.

```dockerfile
# set alpine as the base image of the Dockerfile
FROM alpine:latest

# update the package repository and install Tor
RUN apk update && apk add tor

# Copy over the torrc created above and set the owner to `tor`
COPY torrc /etc/tor/torrc
RUN chown -R tor /etc/tor

# Set `tor` as the default user during the container runtime
USER tor

# Set `tor` as the entrypoint for the image
ENTRYPOINT ["tor"]

# Set the default container command
# This can be overridden later when running a container
CMD ["-f", "/etc/tor/torrc"]
```

The original build used a different final instruction. Here's the build command and an excerpt from that run:

```shell
$ docker build -t palnabarun/tor .
Sending build context to Docker daemon  67.58kB
Step 1/6 : FROM alpine:latest
 ---> a24bb4013296
Step 2/6 : RUN apk update && apk add tor
 ---> Using cache
 ---> a5ea632ba987
Step 3/6 : COPY torrc /etc/tor/torrc
 ---> 5b351b9847bc
Step 4/6 : RUN chown -R tor /etc/tor
 ---> Running in 1f6950f03475
Removing intermediate container 1f6950f03475
 ---> 060ded5c532c
Step 5/6 : USER tor
 ---> Running in aa0553be76dc
Removing intermediate container aa0553be76dc
 ---> d763c1181285
...
Successfully built 13c889f5b018
Successfully tagged palnabarun/tor:latest
```

You might also be wondering what is the image size?

```shell
$ docker image ls | grep palnabarun/tor
palnabarun/tor  latest  13c889f5b018    About a minute ago 21.1MB
```

> The image is just a mere 21.1MB. Building docker images using [Alpine Linux][alpine] as base results in a very lightweight image.

Let's run the proxy.

```shell
$ docker run \
    --rm \
    --detach \
    --name tor \
    --publish 127.0.0.1:9050:9050 \
    palnabarun/tor
```

The proxy needs time to establish a Tor circuit before it can handle requests.

The Tor config and Dockerfile can be found [here][github-repo] and there is a ready to consume image on [Docker Hub][dockerhub-repo]

## Using the proxy

Let's test whether the proxy is working correctly by some simple `curl` calls.

The request below is not going through the proxy and hence would show your ISP provided IP address.

```shell
$ curl https://check.torproject.org/api/ip
{"IsTor":false,"IP":"49.30.XX.XX"}
```

Now, if we specify the Tor proxy when making the request, the IP address would be different.

```shell
$ curl --socks5 127.0.0.1:9050 https://check.torproject.org/api/ip
{"IsTor":true,"IP":"185.220.XXX.XXX"}
```

Also, notice the value of `IsTor` in both the cases, the service running at `check.torproject.org` knows whether the traffic was routed through the Tor network.

The very same proxy can be used in your browser by going to the Network Settings and changing to a manual proxy configuration. I, however, highly recommend to use the [Tor browser][tor-browser] if you just want to browse the internet through Tor.

> Note: The IP addresses are partially redacted for privacy reasons.

---

If you are like me who cherishes reading RFCs, check out the following links

- [The original Tor design](https://svn-archive.torproject.org/svn/projects/design-paper/tor-design.pdf)
- [Tor v3 onion services protocol](https://spec.torproject.org/rend-spec/index.html)


[dns-tor-proxy]: https://github.com/kushaldas/dns-tor-proxy
[tor-about]: https://www.torproject.org/about/history/
[tor-architecture]: https://2019.www.torproject.org/about/overview.html.en#thesolution
[tor-browser]: https://www.torproject.org/
[tor-debian-install]: https://support.torproject.org/little-t-tor/getting-started/
[tor-donate]: https://donate.torproject.org/
[alpine]: https://alpinelinux.org/
[github-repo]: https://github.com/palnabarun/tor-docker
[dockerhub-repo]: https://hub.docker.com/r/palnabarun/tor
