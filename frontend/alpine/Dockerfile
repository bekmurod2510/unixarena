# Builds the Alpine Linux image that runs in the browser.
# Run it with `npm run build:vm`, not directly.
#
# Adapted from the v86 project's Alpine recipe (BSD-2-Clause):
# https://github.com/copy/v86/tree/master/tools/docker/alpine

# --- 1. The 32-bit Alpine root filesystem -----------------------------------
FROM --platform=linux/386 docker.io/i386/alpine:3.21.0 AS rootfs

RUN apk add --no-cache openrc alpine-base agetty alpine-conf linux-virt linux-firmware-none \
    bash nano

# Log in as root automatically on the serial console, which is what the web terminal talks to.
RUN sed -i 's/getty 38400 tty1/agetty --autologin root tty1 linux/' /etc/inittab
RUN echo 'ttyS0::respawn:/sbin/agetty --autologin root -s ttyS0 115200 xterm-256color' >> /etc/inittab
RUN echo "root:" | chpasswd
RUN sed -i '/^root:/s|/bin/sh$|/bin/bash|' /etc/passwd

# The second serial console is how the web app sets up and checks challenges.
COPY --chmod=755 arena-agent /usr/local/bin/arena-agent
RUN echo 'ttyS1::respawn:/usr/local/bin/arena-agent' >> /etc/inittab && mkdir -p /var/lib/arena

# https://wiki.alpinelinux.org/wiki/Alpine_Linux_in_a_chroot#Preparing_init_services
RUN for i in devfs dmesg mdev hwdrivers; do rc-update add $i sysinit; done
RUN for i in hwclock modules sysctl hostname syslog bootmisc; do rc-update add $i boot; done
RUN rc-update add killprocs shutdown

# The initramfs needs the 9p modules: the root filesystem is mounted over 9p.
RUN mkinitfs -F "base virtio 9p" $(cat /usr/share/kernel/virt/kernel.release)

# --- 2. Convert it to the format v86 loads over HTTP ------------------------
FROM python:3.14-alpine AS convert

ARG V86_COMMIT=315b2b0b758703ef0e6cc7b4088d6068f83f3c20
ADD https://raw.githubusercontent.com/copy/v86/${V86_COMMIT}/tools/fs2json.py /tools/fs2json.py
ADD https://raw.githubusercontent.com/copy/v86/${V86_COMMIT}/tools/copy-to-sha256.py /tools/copy-to-sha256.py

COPY --from=rootfs / /rootfs

# fs.json is the file index; rootfs/ holds each file, compressed, named by its hash.
RUN mkdir -p /out/rootfs \
 && python /tools/fs2json.py --zstd --out /out/fs.json /rootfs \
 && python /tools/copy-to-sha256.py --zstd /rootfs /out/rootfs

# --- 3. Only the converted files leave the build ----------------------------
FROM scratch AS export
COPY --from=convert /out /
