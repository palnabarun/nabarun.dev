.PHONY: serve build clean download-theme

DESTINATION?=site
ifeq ($(VERCEL_ENV),preview)
BASE_URL?=https://$(VERCEL_URL)/
else
BASE_URL?=https://nabarun.dev
endif

serve:
	hugo server

build:
	hugo --baseURL $(BASE_URL) --destination $(DESTINATION) --cleanDestinationDir --minify

legacy-deploy:
	./deploy.sh

clean:
	rm -rf $(DESTINATION)

download-theme:
	git submodule update --init --recursive
