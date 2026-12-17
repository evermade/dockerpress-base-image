const fs = require("node:fs");
const path = require("node:path");

const nunjucks = require("nunjucks");

const defaultDebianVersion = "debian13";

// Each architecture is built on a native runner and merged into a single multi-arch tag.
const architectures = [
	{ name: "amd64", os: "ubuntu-latest", platform: "linux/amd64" },
	{ name: "arm64", os: "ubuntu-24.04-arm", platform: "linux/arm64" },
];

const versions = {
	debian13: {
		defaultPHPVersion: "8.3",
		phpVersions: {
			8.2: {
				// https://hub.docker.com/layers/library/php/8.2.37-fpm-trixie/
				image:
					"docker.io/library/php:8.2.37-fpm-trixie@sha256:c82c6ffc25a0b05b2771aa4285cc106b78dd9d2167b13d110d0f5d4d415a188d",
				version: "8.2.37",
			},
			8.3: {
				// https://hub.docker.com/layers/library/php/8.3.38-fpm-trixie/
				image:
					"docker.io/library/php:8.3.38-fpm-trixie@sha256:93fdae7b5c595073761b0118d9562d5126674e392e04f49d8e63cf514a6f5e00",
				version: "8.3.38",
			},
			8.4: {
				// https://hub.docker.com/layers/library/php/8.4.29-fpm-trixie/
				image:
					"docker.io/library/php:8.4.29-fpm-trixie@sha256:6a8a761e2d77262f5fc75ed5682161d24fc0806cc69aebcc3f052c17175f278f",
				version: "8.4.29",
			},
			8.5: {
				// https://hub.docker.com/layers/library/php/8.5.14-fpm-trixie/
				image:
					"docker.io/library/php:8.5.14-fpm-trixie@sha256:57107637447765c183f75bf4e1841f33439e9fb4c10329cbc3b740f2c9971500",
				version: "8.5.14",
			},
		},
	},
};

const phpVersions = Object.values(versions)
	.map((v) => v.phpVersions)
	.reduce((acc, phpVersions) => {
		const versions = Object.keys(phpVersions);
		const uniqueVersions = versions.filter((value) => !acc.includes(value));
		return acc.concat(uniqueVersions);
	}, []);

// Generate Dockerfiles for each PHP variant.
fs.rmSync(path.resolve(__dirname, "library"), { recursive: true, force: true });

for (const debianVersion in versions) {
	for (const phpMajorMinorVersion in versions[debianVersion].phpVersions) {
		const php = versions[debianVersion].phpVersions[phpMajorMinorVersion];

		nunjucks.render(
			path.resolve(__dirname, "Dockerfile.template.njk"),
			{
				baseImage: php.image,
				debianVersion,
				phpMajorMinorVersion,
			},
			(err, res) => {
				if (err) {
					throw err;
				}

				const versionDirPath = path.resolve(
					__dirname,
					"library",
					debianVersion,
					phpMajorMinorVersion,
				);

				if (!fs.existsSync(versionDirPath)) {
					fs.mkdirSync(versionDirPath, { recursive: true });
				}

				fs.writeFileSync(path.resolve(versionDirPath, "Dockerfile"), res);
			},
		);
	}
}

// Generate build.yml that includes all of the PHP variants.
nunjucks.render(
	path.resolve(__dirname, ".github/workflows/build.yml.template.njk"),
	{
		architectures,
		defaultDebianVersion,
		phpVersions,
		versions,
	},
	(err, res) => {
		if (err) {
			throw err;
		}

		fs.writeFileSync(
			path.resolve(__dirname, ".github/workflows/build.yml"),
			res,
		);
	},
);
