import pathlib
r=pathlib.Path(__file__).parent
css=(r/'src/styles.css').read_text()
js='\n'.join((r/f'src/{n}.js').read_text() for n in ['data','core','views1','views2','sync'])
head='<title>Rollcall</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n'
body=f'<style>\n{css}</style>\n<div class="app" id="app"></div>\n<script>\n{js}\n</script>\n'
(r/'dist').mkdir(exist_ok=True)
(r/'dist/artifact.html').write_text(head+body)
(r/'dist/index.html').write_text('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'+head+'</head>\n<body>\n'+body+'</body>\n</html>\n')
print('ok', len(body))
